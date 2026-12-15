import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { firstOf, isEmpty, lastOf } from '../utils/arrays.js';
import { getRoot, isLTR } from '../utils/dom.js';
import { addSafeEventListeners, getElementFromPath } from '../utils/events.js';
import { wrap } from '../utils/math.js';
import { claimTabIndex, releaseTabIndex } from '../utils/tab-index.js';
import { isFunction } from '../utils/types.js';
import {
  addKeybindings,
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  endKey,
  homeKey,
  type KeyBindingControllerOptions,
} from './key-bindings.js';

type RovingFocusHost = ReactiveControllerHost & HTMLElement;

/**
 * Whether an arrow axis navigates. A predicate, for a host that changes
 * orientation at runtime, binds the keys only while it returns `true`, so the
 * browser keeps the keys of an inactive axis, for example to scroll the page.
 */
type RovingFocusAxis = boolean | (() => boolean);

/**
 * The roving tab index that a {@link RovingFocusController} claims on its
 * items: the tab stop is the item focused last, else the first selected item,
 * else the first item that can hold it. The others get `-1`.
 */
type RovingTabStopOptions<T extends Element> = {
  /**
   * Whether the items run a roving tab index. While it returns `false`, the
   * controller releases its claims. Defaults to `true`.
   */
  active?: () => boolean;
  /** The items that take a claim, in order. Defaults to `items`. */
  claimed?: () => readonly T[];
  /** Whether `item` can hold the tab stop. Defaults to every claimed item. */
  canHold?: (item: T) => boolean;
  /** Whether `item` is selected. */
  selected?: (item: T) => boolean;
  /**
   * Whether the item focused last keeps the tab stop. With `false`, the tab
   * stop stays on the selected item, as in a radio group. Default `true`.
   */
  remembersFocus?: boolean;
  /**
   * Whether the items take the focus without a tab index, such as buttons.
   * The tab stop then gets no `tabindex` instead of `0`. Default `false`.
   */
  focusable?: boolean;
};

type ResolvedTabStopOptions<T extends Element> = Required<
  Omit<RovingTabStopOptions<T>, 'selected'>
> &
  Pick<RovingTabStopOptions<T>, 'selected'>;

type RovingFocusControllerOptions<T extends Element> = {
  /** The keyboard-navigable items, in order, without the inert ones. */
  items: () => T[];
  /**
   * The item that navigation moves from. Defaults to the item that has the
   * focus or holds the focused element.
   */
  current?: () => T | null | undefined;
  /** Moves the focus to `item`. The host owns any side effects. */
  focusItem: (item: T) => void;
  /** Runs with the current item on Enter and on Space, once per press. */
  activateItem?: (item: T) => void;
  /** Whether ArrowLeft and ArrowRight navigate. Defaults to `true`. */
  horizontal?: RovingFocusAxis;
  /** Whether ArrowUp and ArrowDown navigate. Defaults to `false`. */
  vertical?: RovingFocusAxis;
  /** Whether Home and End jump to the first and last item. Default `true`. */
  homeEnd?: boolean;
  /** Whether the arrow moves wrap around the ends. Default `true`. */
  wrap?: boolean;
  /**
   * How arrow navigation treats a nullish current item:
   * - `skip` - do nothing (default)
   * - `wrap` - navigate from outside the list, so "next" lands on the first
   *   item and "previous" on the last one
   */
  missingCurrent?: 'skip' | 'wrap';
  /** Options forwarded to the underlying key-bindings controller. */
  keybindings?: KeyBindingControllerOptions;
  /**
   * Claims a roving tab index on the items. Call
   * {@link RovingFocusController.syncTabStop} when the items, the selection or
   * `active` change.
   */
  tabStop?: RovingTabStopOptions<T>;
};

/**
 * Implements the roving keyboard navigation of the container components.
 *
 * @remarks
 * Moves wrap over a flat list unless `wrap` is `false`, and the horizontal
 * axis follows the writing direction. A hierarchy, such as the tree, needs its
 * own navigation.
 */
class RovingFocusController<T extends Element> implements ReactiveController {
  private readonly _host: RovingFocusHost;
  private readonly _options: RovingFocusControllerOptions<T>;
  private readonly _tabStopOptions?: ResolvedTabStopOptions<T>;

  /** The items that hold a claim of this controller. */
  private _claimed = new Set<T>();
  private _tabStop?: T;
  private _lastFocused?: T;
  private _listening = false;

  /** The item in the tab order, while the controller claims a tab stop. */
  public get tabStop(): T | undefined {
    return this._tabStop;
  }

  constructor(host: RovingFocusHost, options: RovingFocusControllerOptions<T>) {
    this._host = host;
    this._options = options;

    const {
      horizontal = true,
      vertical = false,
      homeEnd = true,
      activateItem,
      keybindings,
    } = options;

    const bindings = addKeybindings(host, keybindings);
    const gate = keybindings?.bindingDefaults?.when;
    // The axis predicate keeps the `when` of the host's binding defaults.
    const axis = (enabled: RovingFocusAxis) =>
      isFunction(enabled)
        ? { when: () => enabled.call(host) && (gate?.call(host) ?? true) }
        : undefined;

    if (horizontal) {
      bindings
        .set(arrowLeft, () => this._move(-1, true), axis(horizontal))
        .set(arrowRight, () => this._move(1, true), axis(horizontal));
    }

    if (vertical) {
      bindings
        .set(arrowUp, () => this._move(-1, false), axis(vertical))
        .set(arrowDown, () => this._move(1, false), axis(vertical));
    }

    if (homeEnd) {
      bindings
        .set(homeKey, () => this._focus(firstOf(this._options.items())))
        .set(endKey, () => this._focus(lastOf(this._options.items())));
    }

    if (activateItem) {
      bindings.setActivateHandler(() => this._activate(), { repeat: false });
    }

    if (options.tabStop) {
      this._tabStopOptions = {
        active: () => true,
        claimed: options.items,
        canHold: () => true,
        remembersFocus: true,
        focusable: false,
        ...options.tabStop,
      };
    }

    host.addController(this);
  }

  /**
   * Listens on the shadow root: a focus move inside it never reaches the
   * host. @internal
   */
  public hostConnected(): void {
    if (!this._listening && this._tabStopOptions?.remembersFocus) {
      this._listening = true;
      addSafeEventListeners(
        this._host.shadowRoot ?? this._host,
        ['focusin'],
        this._handleFocusIn
      );
    }
  }

  /** Moves the tab stop to the focused item, with two claims. */
  private readonly _handleFocusIn = (event: Event): void => {
    // The innermost item: an item of a nested container belongs to it.
    const item = getElementFromPath<T>(
      (element) => this._claimed.has(element as T),
      event
    );

    if (!item) {
      return;
    }

    this._lastFocused = item;

    if (item !== this._tabStop && this._tabStopOptions!.canHold(item)) {
      if (this._tabStop) {
        claimTabIndex(this._tabStop, '-1', this);
      }

      claimTabIndex(item, this._stopValue, this);
      this._tabStop = item;
    }
  };

  private get _stopValue(): '0' | null {
    return this._tabStopOptions?.focusable ? null : '0';
  }

  private _focus(item?: T): void {
    if (item) {
      this._options.focusItem.call(this._host, item);
    }
  }

  private _move(delta: -1 | 1, rtlAware: boolean): void {
    const items = this._options.items();
    const current = this._current(items);

    if (
      isEmpty(items) ||
      (!current && this._options.missingCurrent !== 'wrap')
    ) {
      return;
    }

    // An item outside the set gives -1, so the move wraps in from an edge,
    // also without `wrap`.
    const index = current ? items.indexOf(current) : -1;
    const direction = rtlAware && !isLTR(this._host) ? -delta : delta;
    const target = index + direction;

    this._focus(
      this._options.wrap === false && index > -1
        ? items[target]
        : items[wrap(0, items.length - 1, target)]
    );
  }

  private _activate(): void {
    const items = this._options.items();
    const current = this._current(items);

    if (current && items.includes(current)) {
      this._options.activateItem!.call(this._host, current);
    }
  }

  private _current(items: T[]): T | null | undefined {
    if (this._options.current) {
      return this._options.current();
    }

    const active = getRoot(this._host)?.activeElement;
    return active
      ? items.find((item) => item === active || item.contains(active))
      : undefined;
  }

  //#region Public API

  /**
   * Claims the tab index of the items: `-1`, and the tab stop its own value.
   * Releases the items that left, and all of them while not `active`.
   */
  public syncTabStop(): void {
    const options = this._tabStopOptions;

    if (!options) {
      return;
    }

    const active = options.active();
    const claimed = active ? options.claimed() : [];
    const kept = new Set(claimed);

    for (const item of this._claimed) {
      if (!kept.has(item)) {
        releaseTabIndex(item, this);
      }
    }

    this._claimed = kept;

    if (!active) {
      this._tabStop = undefined;
      return;
    }

    if (this._lastFocused && !kept.has(this._lastFocused)) {
      this._lastFocused = undefined;
    }

    const { canHold, selected } = options;
    const last = this._lastFocused;

    this._tabStop =
      (last && canHold(last) ? last : undefined) ??
      (selected && claimed.find((item) => canHold(item) && selected(item))) ??
      claimed.find(canHold);

    for (const item of claimed) {
      claimTabIndex(
        item,
        item === this._tabStop ? this._stopValue : '-1',
        this
      );
    }
  }

  /**
   * Forgets the item focused last, unless the focus is still in it, and
   * syncs the tab stop, so it moves to the selected item.
   */
  public resetTabStop(): void {
    if (this._lastFocused && !this._lastFocused.matches(':focus-within')) {
      this._lastFocused = undefined;
    }

    this.syncTabStop();
  }

  //#endregion
}

/** Creates a {@link RovingFocusController} for the given host. */
export function addRovingFocusController<T extends Element>(
  host: RovingFocusHost,
  options: RovingFocusControllerOptions<T>
): RovingFocusController<T> {
  return new RovingFocusController(host, options);
}

export type {
  RovingFocusController,
  RovingFocusControllerOptions,
  RovingTabStopOptions,
};
