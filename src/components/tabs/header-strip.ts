import type { ReactiveController, ReactiveElement } from 'lit';
import { type Ref, ref } from 'lit/directives/ref.js';
import type { StyleInfo } from 'lit/directives/style-map.js';
import { finishCSSTransitions } from '#animations/css-transitions.js';
import { addResizeObserverController } from '#internals/controllers/resize-observer.js';
import {
  createFrame,
  type FrameTimer,
  requestFrame,
} from '#internals/timing.js';
import {
  isHTMLElement,
  isLTR,
  replaceStyles,
  setStyles,
} from '#internals/utils/dom.js';
import { asNumber } from '#internals/utils/math.js';
import { equal } from '#internals/utils/objects.js';
import type { TabsAlignment, TabsHeaderPosition } from '../types.js';
import { getTabHeader, isColumn, TAB_HEADER } from './tab-dom.js';
import type IgcTabComponent from './tab.js';

const EDGE_TOLERANCE = 1;

/** The height of the `max-height` probe without a `max-height`, as in tabs.base.scss. */
const NO_MAX_HEIGHT = 100_000;

/** A box on the scroll axis: the inline axis of a row, the block axis of a column. */
type Extent = {
  min: number;
  max: number;
  size: number;
};

/** The names of the scroll axis: the inline axis of a row, the block axis of a column. */
type Axis = {
  /** The physical side at the lower coordinate, and the one at the higher. */
  lowSide: 'left' | 'top';
  highSide: 'right' | 'bottom';
  /** The side that the indicator moves from, which follows the direction in a row. */
  insetSide: 'inline-start' | 'top';
  size: 'width' | 'height';
  offset: 'offsetLeft' | 'offsetTop';
  offsetSize: 'offsetWidth' | 'offsetHeight';
  client: 'clientLeft' | 'clientTop';
  clientSize: 'clientWidth' | 'clientHeight';
  scroll: 'scrollLeft' | 'scrollTop';
  scrollSize: 'scrollWidth' | 'scrollHeight';
  translate: 'translateX' | 'translateY';
};

const ROW: Axis = {
  lowSide: 'left',
  highSide: 'right',
  insetSide: 'inline-start',
  size: 'width',
  offset: 'offsetLeft',
  offsetSize: 'offsetWidth',
  client: 'clientLeft',
  clientSize: 'clientWidth',
  scroll: 'scrollLeft',
  scrollSize: 'scrollWidth',
  translate: 'translateX',
};

const COLUMN: Axis = {
  lowSide: 'top',
  highSide: 'bottom',
  insetSide: 'top',
  size: 'height',
  offset: 'offsetTop',
  offsetSize: 'offsetHeight',
  client: 'clientTop',
  clientSize: 'clientHeight',
  scroll: 'scrollTop',
  scrollSize: 'scrollHeight',
  translate: 'translateY',
};

/** A `Ref` that `_bind` can write: the `value` of a Lit `Ref` is readonly. */
type ElementRef = { value?: HTMLElement };

/** What a directive of `refs` does with its element. */
type BindOptions = {
  /** Keeps the element. */
  holder?: ElementRef;
  /** Runs when the ref callback gets the element. */
  added?: (element: HTMLElement) => void;
  /** Runs when the ref callback drops the element, such as on a disconnect. */
  removed?: (element: HTMLElement) => void;
};

type RefDirectiveResult = ReturnType<typeof ref>;

type StripElement =
  | 'container'
  | 'inner'
  | 'indicator'
  | 'heightProbe'
  | 'maxHeightProbe'
  | 'directionProbe';

/** What the tabs report to the header strip. The strip reads each one when it needs it. */
export interface HeaderStripOptions {
  tabs: () => readonly IgcTabComponent[];
  selected: () => IgcTabComponent | undefined;
  focused: () => IgcTabComponent | undefined;
  /** The side of the panels that the headers are on. */
  position: () => TabsHeaderPosition;
  alignment: () => TabsAlignment;
}

/**
 * The offset of `element` from the page on one axis. Unlike client rectangles, offsets
 * ignore transforms. Each offset parent counts, because the parts of the tabs are not
 * offset parents of a header.
 */
function getPageOffset(element: HTMLElement, axis: Axis): number {
  let offset = element[axis.offset];

  for (
    let parent = element.offsetParent;
    isHTMLElement(parent);
    parent = parent.offsetParent
  ) {
    offset += parent[axis.offset] + parent[axis.client];
  }

  return offset;
}

/** The padding and the border of `style` on one axis. */
function getFrame(style: CSSStyleDeclaration, axis: Axis): number {
  return [axis.lowSide, axis.highSide].reduce(
    (sum, side) =>
      sum +
      asNumber(style.getPropertyValue(`padding-${side}`)) +
      asNumber(style.getPropertyValue(`border-${side}-width`)),
    0
  );
}

/** How far `extent` passes the `max` (or `min`) edge of `bounds`, else 0. */
function pastEdge(
  extent: Extent,
  bounds: Omit<Extent, 'size'>,
  edge: 'min' | 'max'
): number {
  const offset = extent[edge] - bounds[edge];
  // A header that does not render has an empty box at the origin.
  return extent.size && (edge === 'max' ? offset : -offset) > EDGE_TOLERANCE
    ? offset
    : 0;
}

/**
 * The layout of the header strip of the tabs. It measures the strip and each tab
 * header, shows the scroll buttons, scrolls a tab into view and moves the selected
 * indicator. The tabs report their tabs, selection and focus, and render the strip
 * from its read-only state.
 */
export class HeaderStripController implements ReactiveController {
  //#region Internal state

  private readonly _host: ReactiveElement;
  private readonly _options: HeaderStripOptions;

  private readonly _inner: ElementRef = {};
  private readonly _indicator: ElementRef = {};
  private readonly _heightProbe: ElementRef = {};
  private readonly _maxHeightProbe: ElementRef = {};

  /** Observes the scroll container, the probes and each tab header. */
  private readonly _resizeController: ReturnType<
    typeof addResizeObserverController
  >;

  private readonly _layoutFrame: FrameTimer;

  /** The keys render before hydration. */
  private _styles: StyleInfo = {
    '--_tabs-count': '',
    '--_ig-tabs-width': '',
    '--_ig-tabs-height': '',
    'max-height': '',
  };

  private _hasScrollButtons = false;
  private _scrollButtonsDisabled = { start: true, end: false };

  /** Whether the next layout scrolls the selected tab into view. */
  private _scrollOnLayout = false;

  private _firstRender = true;

  /** The height of the height probe at the last check, and whether it was definite. */
  private _heightCheck = { probe: -1, definite: false };

  /** The width and the height of the container at the last resize. */
  private _containerSize = [-1, -1];

  /** The probes of the height limit. */
  private readonly _limitProbes = new WeakSet<Element>();

  /** The heights of the probes at the last resize, else 0. */
  private readonly _probeHeights = new WeakMap<Element, number>();

  /** The headers that the observer reported, so that a later report is a change of size. */
  private readonly _reportedHeaders = new WeakSet<Element>();

  /** The alignment and the direction at the last update, which place the indicator. */
  private _last: { alignment?: TabsAlignment; ltr: boolean } = { ltr: false };

  private get _isColumn(): boolean {
    return isColumn(this._options.position());
  }

  private get _axis(): Axis {
    return this._isColumn ? COLUMN : ROW;
  }

  /** Whether the end of the scroll axis is its larger coordinate. */
  private get _endIsMax(): boolean {
    return this._isColumn || isLTR(this._host);
  }

  //#endregion

  //#region Public properties

  /**
   * The directives that bind the elements of the strip in the template of the tabs.
   * A directive that observes its element observes it in the ref callback, because a
   * ref gets no element while the host renders disconnected (#2416).
   */
  public readonly refs: Readonly<Record<StripElement, RefDirectiveResult>>;

  /** The scroll container, for the key bindings of the tabs. */
  public readonly container: Ref<HTMLElement> = {};

  /** The measured styles of the scroll container. */
  public get styles(): Readonly<StyleInfo> {
    return this._styles;
  }

  /** Whether the headers overflow the strip, so that the scroll buttons show. */
  public get hasScrollButtons(): boolean {
    return this._hasScrollButtons;
  }

  /** The scroll buttons that are disabled, because the strip is at that edge. */
  public get scrollButtonsDisabled(): Readonly<{
    start: boolean;
    end: boolean;
  }> {
    return this._scrollButtonsDisabled;
  }

  /**
   * Whether the first render, which shows at once, still lasts. It ends a frame after
   * the strip first shows.
   */
  public get firstRender(): boolean {
    return this._firstRender;
  }

  //#endregion

  constructor(host: ReactiveElement, options: HeaderStripOptions) {
    this._host = host;
    this._options = options;

    this._resizeController = addResizeObserverController(host, {
      callback: (entries) => this._handleResize(entries),
      options: { box: 'border-box' },
      target: null,
      requestUpdate: false,
    });

    this._layoutFrame = createFrame(
      () => host.isConnected && this._refreshLayout(),
      host
    );

    const observe = (element: HTMLElement): void =>
      this._resizeController.observe(element);
    const observeLimit = (probe: HTMLElement): void => {
      this._limitProbes.add(probe);
      observe(probe);
    };

    this.refs = {
      container: this._bind({
        holder: this.container,
        added: (container) => {
          observe(container);
          container.addEventListener('scroll', this._handleScroll, {
            passive: true,
          });
        },
        removed: (container) =>
          container.removeEventListener('scroll', this._handleScroll),
      }),
      inner: this._bind({ holder: this._inner }),
      indicator: this._bind({ holder: this._indicator }),
      heightProbe: this._bind({
        holder: this._heightProbe,
        added: observeLimit,
      }),
      maxHeightProbe: this._bind({
        holder: this._maxHeightProbe,
        added: observeLimit,
      }),
      directionProbe: this._bind({ added: observe }),
    };

    host.addController(this);
  }

  //#region Lit lifecycle

  /** @internal */
  public hostUpdate(): void {
    const alignment = this._options.alignment();
    const ltr = isLTR(this._host);

    if (alignment !== this._last.alignment || ltr !== this._last.ltr) {
      this._last = { alignment, ltr };
      this._setIndicator(this._options.selected());
    }
  }

  //#endregion

  //#region Event handlers

  private _handleResize(entries: ResizeObserverEntry[]): void {
    const container = this.container.value;
    const column = this._isColumn;
    const alignment = this._options.alignment();
    // The height of a column moves the headers that `alignment` centers or ends.
    const moves = column && (alignment === 'center' || alignment === 'end');
    let resized = false;
    let moved = false;
    let replaced = false;
    let headerResized = false;

    for (const { target, borderBoxSize } of entries) {
      const [{ inlineSize, blockSize }] = borderBoxSize;

      if (target === container) {
        const [width, height] = this._containerSize;

        // Hidden tabs cannot scroll, so the selected tab scrolls into view when they show.
        this._scrollOnLayout ||= width === 0 && inlineSize > 0;

        // The panels also size the container, so a row measures only its width.
        resized ||= !column && inlineSize !== width;
        moved ||= moves && blockSize !== height;
        this._containerSize = [inlineSize, blockSize];
      } else if (this._limitProbes.has(target)) {
        // Only a column limits the panels, to a definite height or a `max-height`.
        resized ||=
          column && blockSize !== (this._probeHeights.get(target) ?? 0);
        this._probeHeights.set(target, blockSize);
      } else if (target.matches(TAB_HEADER)) {
        resized = true;
        // A header that a render replaced reports a zero size on removal.
        replaced ||= !target.isConnected;
        headerResized ||= this._reportedHeaders.has(target);
        this._reportedHeaders.add(target);
      } else {
        // The direction probe.
        resized = true;
      }
    }

    if (replaced) {
      this._observeHeaders();
    }

    // After a header changes size, such as a tab that hides or shows, the refresh can
    // size the other headers through the tab count and the scroll buttons. In a column,
    // the height limit of the panels and the scroll buttons also size the container.
    // The observer reports a loop when that happens in this frame. The first report of
    // a header comes before any change, so it refreshes at once.
    if (resized && (column || headerResized)) {
      this._layoutFrame.start();
    } else if (resized) {
      this._refreshLayout();
    } else if (moved) {
      this._setIndicator(this._options.selected());
    }
  }

  // The container has this listener only while `container` holds it.
  private readonly _handleScroll = (): void => {
    this._setScrollPositionState(this.container.value!);
  };

  //#endregion

  //#region Internal API

  private _bind({ holder, added, removed }: BindOptions): RefDirectiveResult {
    let current: HTMLElement | undefined;

    // Lit calls a ref callback with `undefined` before each new element.
    return ref((element?: Element) => {
      if (current) {
        removed?.(current);
      }

      current = isHTMLElement(element) ? element : undefined;

      if (holder) {
        holder.value = current;
      }

      if (current) {
        added?.(current);
      }
    });
  }

  private _refreshLayout(): void {
    const selected = this._options.selected();

    this._updateLayout();
    this._setIndicator(selected);

    if (this._scrollOnLayout) {
      this._scrollOnLayout = false;
      this._scrollTabIntoView(selected);
    }
  }

  /**
   * Lays the tabs out again once a change between a row and a column renders. An
   * axis with hidden overflow keeps its scroll offset, so both start over. The
   * indicator changes axis at once.
   */
  private async _applyHeaderPosition(): Promise<void> {
    await this._host.updateComplete;

    this.container.value?.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    });
    await this._scrollTabIntoView(
      this._options.focused() ?? this._options.selected()
    );
    this._setIndicator(this._options.selected(), false);
  }

  /** Observes the header of each tab once the tabs render, and stops for the old ones. */
  private async _observeHeaders(): Promise<void> {
    await Promise.all(this._options.tabs().map((tab) => tab.updateComplete));

    const controller = this._resizeController;
    const others = [...controller.targets].filter(
      (target) => !target.matches(TAB_HEADER)
    );

    controller.sync([
      ...others,
      ...this._options
        .tabs()
        .map(getTabHeader)
        .filter((header) => !!header),
    ]);
  }

  /**
   * Measures the strip and every tab header. On scroll, the cheaper
   * `_setScrollPositionState()` runs.
   */
  private _updateLayout(): void {
    const tabs = this._options.tabs();
    const headers = tabs.map(getTabHeader);
    const container = this.container.value;
    const probe = this._heightProbe.value;
    const column = this._isColumn;
    // A hidden tab gets no track, so `justify` leaves no gap for it.
    const rendered = headers.filter(
      (header) => header?.checkVisibility() ?? true
    );
    const count = String(rendered.length || tabs.length);

    // Hidden tabs measure nothing, so they keep the layout they showed with. Tabs
    // that never showed get the tab count, so that their tracks exist when they show.
    if (!container?.checkVisibility()) {
      this._setStyles({
        ...this._styles,
        '--_tabs-count': this._styles['--_tabs-count'] || count,
      });
      return;
    }

    // The probe is as tall as a column with a definite height, else 0, so that the
    // panels can grow a column with an auto height. A `max-height` also limits them.
    const definite =
      column && probe ? this._getDefiniteHeight(container, probe) : 0;
    const limit = definite || (column ? this._getMaxHeight() : 0);
    // The room of the headers: the width of a row, or the height limit of a column.
    const room = column ? limit : this._getSize(container);

    this._setStyles({
      '--_tabs-count': count,
      '--_ig-tabs-width': column ? '' : `${room}px`,
      '--_ig-tabs-height': limit ? `${limit}px` : '',
      // Only the limit of a `max-height`: the height probe is in the container.
      'max-height': limit && !definite ? `${limit}px` : '',
    });

    // The tabs alone, because the scroll size includes the scroll buttons. Subpixel
    // sizes, so that the rounding of many headers does not add up.
    const tabsSize = headers.reduce(
      (sum, header) => sum + (header ? this._getSize(header) : 0),
      0
    );

    // A column scrolls only with a height limit.
    this._setScrollPositionState(
      container,
      (room > 0 || !column) && tabsSize > room + EDGE_TOLERANCE
    );
  }

  private _setStyles(next: StyleInfo): void {
    if (!equal(this._styles, next)) {
      this._styles = next;
      this._host.requestUpdate();
    }
  }

  /**
   * The height of the `probe`, else 0 when the parent sizes the tabs from their
   * content, such as a grid row with an auto height, so that the panels grow them.
   * Such a parent grows the container with a taller probe. The check runs again when
   * the height of the probe changes.
   */
  private _getDefiniteHeight(
    container: HTMLElement,
    probe: HTMLElement
  ): number {
    const height = this._getSize(probe);

    if (height && height !== this._heightCheck.probe) {
      const before = this._getSize(container);
      const restore = replaceStyles(probe, { 'block-size': `${2 * height}px` });
      const definite = this._getSize(container) <= before + EDGE_TOLERANCE;
      restore();

      this._heightCheck = { probe: height, definite };
    }

    return this._heightCheck.definite ? height : 0;
  }

  /**
   * The border-box size of `element` on the scroll axis, which transforms and `zoom`
   * do not scale. 0 without a box, where the computed size is the specified one,
   * such as `100%`.
   */
  private _getSize(element: Element): number {
    if (!element.checkVisibility()) {
      return 0;
    }

    const axis = this._axis;
    const style = getComputedStyle(element);
    const size = asNumber(style[axis.size]);

    return style.boxSizing === 'border-box'
      ? size
      : size + getFrame(style, axis);
  }

  /** The extent of `element` on the scroll axis, from the page. */
  private _getExtent(element: HTMLElement): Extent {
    const axis = this._axis;
    const min = getPageOffset(element, axis);
    const size = element[axis.offsetSize];

    return { min, max: min + size, size };
  }

  /**
   * The `max-height` of the tabs without their padding and border, else 0. The probe
   * takes it in any unit that does not depend on the parent.
   */
  private _getMaxHeight(): number {
    // The probe renders with the container, which `_updateLayout` found.
    const max = this._getSize(this._maxHeightProbe.value!);

    if (!max || max >= NO_MAX_HEIGHT - EDGE_TOLERANCE) {
      return 0;
    }

    const style = getComputedStyle(this._host);
    const frame =
      style.boxSizing === 'border-box' ? getFrame(style, COLUMN) : 0;

    return Math.max(max - frame, 0);
  }

  /**
   * The bounds of the strip without the sticky scroll buttons, from the page. Offsets
   * ignore the scroll of the strip, so the bounds move with it.
   */
  private _getVisibleBounds(container: HTMLElement): Omit<Extent, 'size'> {
    const axis = this._axis;
    const style = getComputedStyle(container);
    const [low, high] = [axis.lowSide, axis.highSide].map((side) =>
      asNumber(style.getPropertyValue(`scroll-padding-${side}`))
    );
    const start =
      this._getExtent(container).min +
      container[axis.client] +
      container[axis.scroll];

    return { min: start + low, max: start + container[axis.clientSize] - high };
  }

  /** Scrolls the strip on its axis, with the `scroll-behavior` of the strip. */
  private _scrollBy(container: HTMLElement, offset = 0): void {
    if (offset) {
      const options: ScrollToOptions = {};

      options[this._axis.lowSide] = offset;
      container.scrollBy(options);
    }
  }

  /** Unlike `Element.scrollIntoView()`, it scrolls only the strip, never the page. */
  private async _scrollTabIntoView(tab?: IgcTabComponent): Promise<void> {
    // Measures after the pending render, such as a new selection, and again after each
    // render of what it measured, such as a new tab count that brings in the scroll
    // buttons, which move every tab.
    await this._host.updateComplete;

    for (let pass = 0; pass < 3; pass++) {
      this._updateLayout();

      if (!this._host.isUpdatePending) {
        break;
      }

      await this._host.updateComplete;
    }

    const container = this.container.value;
    const header = getTabHeader(tab);

    if (!(container && header)) {
      return;
    }

    // A strip that does not render, such as in a closed `<details>`, keeps the layout
    // it had, so the next layout scrolls again with the current scroll buttons.
    this._scrollOnLayout ||= !container.checkVisibility();

    const bounds = this._getVisibleBounds(container);
    const extent = this._getExtent(header);
    this._scrollBy(
      container,
      pastEdge(extent, bounds, 'max') || pastEdge(extent, bounds, 'min')
    );
  }

  private _setScrollPositionState(
    container: HTMLElement,
    hasScrollButtons = this._hasScrollButtons
  ): void {
    const axis = this._axis;
    // A right-to-left row has a negative offset.
    const offset = container[axis.scroll];
    const scrollSize = container[axis.scrollSize];
    const clientSize = container[axis.clientSize];
    const disabled = this._scrollButtonsDisabled;

    const start = Math.abs(offset) <= EDGE_TOLERANCE;
    const end =
      Math.abs(Math.abs(offset) + clientSize - scrollSize) <= EDGE_TOLERANCE;

    if (
      this._hasScrollButtons === hasScrollButtons &&
      disabled.start === start &&
      disabled.end === end
    ) {
      return;
    }

    this._hasScrollButtons = hasScrollButtons;
    this._scrollButtonsDisabled = { start, end };

    this._host.requestUpdate();
  }

  /**
   * Moves the indicator to the header of `active`, at once without `animate` or on the
   * first render.
   */
  private async _setIndicator(
    active?: IgcTabComponent,
    animate = true
  ): Promise<void> {
    await this._host.updateComplete;

    const inner = this._inner.value;
    const indicator = this._indicator.value;

    // Hidden tabs keep the indicator they showed with.
    if (!(inner?.checkVisibility() && indicator)) {
      return;
    }

    if (this._firstRender) {
      requestFrame(this._host, () => {
        this._firstRender = false;
      });
    }

    const header = getTabHeader(active);

    if (!header) {
      setStyles(indicator, { visibility: 'hidden' });
      return;
    }

    // The span moves from the start of the content box of the grid.
    const axis = this._axis;
    const style = getComputedStyle(inner);
    const inset =
      asNumber(style.getPropertyValue(`border-${axis.insetSide}-width`)) +
      asNumber(style.getPropertyValue(`padding-${axis.insetSide}`));
    const grid = this._getExtent(inner);
    const { min, max, size } = this._getExtent(header);
    const offset = this._endIsMax
      ? min - (grid.min + inset)
      : max - (grid.max - inset);

    const styles: Partial<CSSStyleDeclaration> = {
      visibility: '',
      width: '',
      height: '',
      transform: `${axis.translate}(${offset}px)`,
    };

    styles[axis.size] = `${size}px`;
    setStyles(indicator, styles);

    if (!animate || this._firstRender) {
      finishCSSTransitions(indicator);
    }
  }

  //#endregion

  //#region Public API

  /** Follows a change of the tabs: observes their headers and lays the strip out again. */
  public tabsChanged(): void {
    this._observeHeaders();
    this._refreshLayout();
  }

  /** Lays the strip out again for a header position set after the first update. */
  public positionChanged(): void {
    if (this._host.hasUpdated) {
      this._applyHeaderPosition();
    }
  }

  /** Scrolls the selected tab into view and moves the selected indicator to it. */
  public selectionChanged(): void {
    const selected = this._options.selected();

    this._scrollTabIntoView(selected);
    this._setIndicator(selected);
  }

  /** Scrolls `tab` into view, such as a tab that takes the focus and not the selection. */
  public scrollIntoView(tab: IgcTabComponent): void {
    this._scrollTabIntoView(tab);
  }

  /** Scrolls the closest header that is past the `direction` edge into view. */
  public scrollTabs(direction: 'start' | 'end'): void {
    // The scroll buttons render in the container.
    const container = this.container.value!;
    const bounds = this._getVisibleBounds(container);
    const edge = (direction === 'end') === this._endIsMax ? 'max' : 'min';
    const offsets = this._options.tabs().map((tab) => {
      const header = getTabHeader(tab);
      return header ? pastEdge(this._getExtent(header), bounds, edge) : 0;
    });
    this._scrollBy(
      container,
      direction === 'end' ? offsets.find(Boolean) : offsets.findLast(Boolean)
    );
  }

  //#endregion
}

/** Creates the header strip layout of `host` and adds it to `host`. */
export function addHeaderStrip(
  host: ReactiveElement,
  options: HeaderStripOptions
): HeaderStripController {
  return new HeaderStripController(host, options);
}
