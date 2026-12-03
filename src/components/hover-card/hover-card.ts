import { html, isServer, LitElement, nothing, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { EaseOut } from '#animations/easings.js';
import { addAnimationController } from '#animations/player.js';
import { fadeOut } from '#animations/presets/fade/index.js';
import { scaleInCenter } from '#animations/presets/scale/index.js';
import { addDelayedToggleController } from '#internals/controllers/delayed-toggle.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import {
  coercedProperty,
  type CoercedPropertyConfig,
} from '#internals/decorators/coerced-property.js';
import { registerComponent } from '#internals/definitions/register.js';
import hintStack from '#internals/hint-stack.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import {
  containsComposed,
  getDeepActiveElement,
  getRoot,
  isLTR,
  setOrRemoveAttribute,
} from '#internals/utils/dom.js';
import { asNumber } from '#internals/utils/math.js';
import { createIdGenerator } from '#internals/utils/strings.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import type { PopoverPlacement } from '../popover/popover.js';
import { getAlignedArrowOffset } from '../popover/position/arrow.js';
import { NativePositionStrategy } from '../popover/position/native.js';
import type { PopoverPositionHost } from '../popover/position/types.js';
import { addHoverCardInterest } from './interest.js';
import { styles } from './themes/hover-card.base.css.js';

export interface IgcHoverCardComponentEventMap {
  igcOpening: CustomEvent<Element>;
  igcOpened: CustomEvent<Element>;
  igcClosing: CustomEvent<Element>;
  igcClosed: CustomEvent<Element>;
}

const showAnimation = scaleInCenter({ duration: 150, easing: EaseOut.Quad });
const hideAnimation = fadeOut({ duration: 75, easing: EaseOut.Sine });

const nextHoverCardId = createIdGenerator('igc-hover-card');

type PositionReaders = {
  placement: () => PopoverPlacement | null | undefined;
  offset: () => number;
  arrow: () => HTMLElement | null;
  arrowOffset: () => number;
  open: () => boolean;
};

/** The inputs of the position strategy. The card flips and hides with its source. */
function createPositionHost(read: PositionReaders): PopoverPositionHost {
  return {
    get placement() {
      return read.placement();
    },
    get offset() {
      return read.offset();
    },
    get arrow() {
      return read.arrow();
    },
    get arrowOffset() {
      return read.arrowOffset();
    },
    get open() {
      return read.open();
    },
    flip: true,
    sameWidth: false,
    scrollStrategy: 'hide',
    anchorRect: null,
  };
}

/**
 * A non-modal preview of what a source leads to, such as a profile card on a
 * user link. The card shows when the user rests the pointer on a source or
 * focuses it. The keyboard reaches the content of the card with `Tab` from the
 * source. One card serves any number of sources: the app fills the content
 * for the source in `igcOpening`.
 *
 * @element igc-hover-card
 *
 * @slot - The content of the card.
 *
 * @csspart base - The surface of the card.
 * @csspart arrow - The arrow, with `with-arrow`.
 *
 * @fires igcOpening - Emitted when the user shows interest in a source, before the show delay, and before a move to
 *   another source. Can be canceled. The detail is the source.
 * @fires igcOpened - Emitted after the card shows for a source on user interest, and after a move. The detail is the
 *   source.
 * @fires igcClosing - Emitted before the card closes on user interaction. Can be canceled. Not emitted for the
 *   `Escape` key. The detail is the source.
 * @fires igcClosed - Emitted after the card closes on user interaction. The detail is the source it showed for.
 */
export default class IgcHoverCardComponent extends EventEmitterMixin<IgcHoverCardComponentEventMap>(
  LitElement
) {
  public static readonly tagName = 'igc-hover-card';
  public static override styles = [componentBase, styles];

  /** Shared config for the delay properties - a negative delay is no delay. */
  private static readonly _delay: CoercedPropertyConfig<
    number,
    IgcHoverCardComponent
  > = {
    transform: ({ value }) => Math.max(0, asNumber(value)),
  };

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcHoverCardComponent);
  }

  //#region Internal state

  private readonly _baseRef = createRef<HTMLElement>();
  private readonly _arrowRef = createRef<HTMLElement>();
  private readonly _player = addAnimationController(this, this._baseRef);

  private readonly _toggle = addDelayedToggleController(this, {
    player: this._player,
    showAnimation,
    hideAnimation,
    delay: (show) => (show ? this.showDelay : this.hideDelay),
    commit: (open) => this._commitOpen(open),
    emit: (name) => this._emitEvent(name),
    onUserShow: () => hintStack.showByInterest(this, this._target),
  });

  private readonly _interest = addHoverCardInterest(this, {
    match: (target) => this._match(target),
    current: () => this._target,
    onInterest: (source) => this._handleInterest(source),
    onCardEnter: () => this._keepOpen(),
    onInterestLost: (immediate) =>
      this._toggle.request({
        show: false,
        withDelay: !immediate,
        withEvents: true,
      }),
    onActivate: () => this._closeNow(),
    onOutsidePress: () => this._closeNow(),
  });

  /** Created on the first show. A server render has no `MutationObserver`. */
  private _strategy?: NativePositionStrategy;

  private _open = false;

  /** The source of the shown card, or of the show in progress. */
  private _target: HTMLElement | null = null;

  /** The source that the card showed for last. */
  private _last: HTMLElement | null = null;

  /** The source that the position strategy is attached to. */
  private _attached: HTMLElement | null = null;

  /** The sources that have the ARIA of the card. */
  private readonly _marked = new Set<HTMLElement>();

  private readonly _dismissCallback = () => this._dismiss();

  //#endregion

  //#region Public properties and attributes

  /**
   * Whether the card is showing.
   *
   * @attr open
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public set open(value: boolean) {
    const state = Boolean(value);

    // Only a change ends a queued or running transition.
    if (state !== this.open) {
      if (!state) {
        this._returnFocus();
      }

      this._toggle.cancel(state);
    }
  }

  public get open(): boolean {
    return this._open;
  }

  /**
   * A CSS selector for the sources of the card, matched in the DOM root of the
   * card. A source must be a link or a button, so that the keyboard reaches
   * it. Elements that match later are sources too.
   *
   * @attr sources
   */
  @property({ reflect: true })
  public sources = '';

  /**
   * Where to place the card relative to its source.
   *
   * @attr placement
   * @default bottom-start
   */
  @property()
  public placement: PopoverPlacement = 'bottom-start';

  /**
   * The offset of the card from its source in pixels.
   *
   * @attr offset
   * @default 8
   */
  @property({ type: Number })
  public offset = 8;

  /**
   * Whether to render an arrow that points at the source.
   *
   * @attr with-arrow
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'with-arrow' })
  public withArrow = false;

  /**
   * The time in milliseconds before the interest of the user shows the card.
   * A negative value is the same as 0.
   *
   * @attr show-delay
   * @default 600
   */
  @property({ attribute: 'show-delay', type: Number })
  @coercedProperty(IgcHoverCardComponent._delay)
  public showDelay = 600;

  /**
   * The time in milliseconds before the end of the interest closes the card.
   * A negative value is the same as 0.
   *
   * @attr hide-delay
   * @default 200
   */
  @property({ attribute: 'hide-delay', type: Number })
  @coercedProperty(IgcHoverCardComponent._delay)
  public hideDelay = 200;

  /** The source that the card shows for, or `null` while it is closed. */
  public get source(): Element | null {
    return this._open ? this._target : null;
  }

  //#endregion

  constructor() {
    super();

    addInternalsController(this, {
      initialARIA: { role: 'group' },
      aria: () => ({
        ariaLabelledByElements: this.source ? [this.source] : null,
      }),
    });
  }

  //#region Life-cycle hooks

  /** @internal */
  public override connectedCallback(): void {
    super.connectedCallback();

    this.id ||= nextHoverCardId();

    // The host is the popover: the platform puts its content after the
    // source in the Tab order, also in Safari.
    if (this.popover !== 'manual') {
      this.popover = 'manual';
    }

    if (this.hasUpdated) {
      this._markSources();
    }

    if (this._open) {
      hintStack.add(this, this._dismissCallback, () => this.source);
      this._syncPosition();
    }
  }

  /** @internal */
  public override disconnectedCallback(): void {
    super.disconnectedCallback();
    hintStack.remove(this);
    this._detach();

    for (const source of this._marked) {
      this._unmark(source);
    }
  }

  protected override firstUpdated(): void {
    // A source that renders after the card.
    if (this._open && !this._target) {
      this._target = this._defaultSource();
      this._syncExpanded();
      this._syncPosition();
    }

    if (this._open) {
      this.updateComplete.then(() => this._player.playExclusive(showAnimation));
    }
  }

  protected override updated(changed: PropertyValues<this>): void {
    if (changed.has('sources')) {
      this._markSources();
    }

    if (
      this._open &&
      (changed.has('placement') ||
        changed.has('offset') ||
        changed.has('withArrow'))
    ) {
      this._syncPlacement();
      this._strategy?.update();
    }
  }

  //#endregion

  //#region Sources

  /** The source of `target`: a match of `sources` outside the card, or `null`. */
  private _match(target: EventTarget | null): HTMLElement | null {
    if (!(this.sources && target instanceof Element)) {
      return null;
    }

    let element: Element | null;

    try {
      element = target.closest(this.sources);
    } catch {
      // Not a valid selector.
      return null;
    }

    return element instanceof HTMLElement && !containsComposed(this, element)
      ? element
      : null;
  }

  private _allSources(): HTMLElement[] {
    const root = getRoot(this);

    if (!(root && this.sources)) {
      return [];
    }

    try {
      return Array.from(root.querySelectorAll(this.sources)).filter(
        (element): element is HTMLElement =>
          element instanceof HTMLElement && !containsComposed(this, element)
      );
    } catch {
      return [];
    }
  }

  /** The current source, else the last one, else the first in document order. */
  private _defaultSource(): HTMLElement | null {
    return (
      (this._target?.isConnected && this._target) ||
      (this._last?.isConnected && this._last) ||
      this._allSources()[0] ||
      null
    );
  }

  //#endregion

  //#region ARIA of the sources

  private _toggleDetails(source: HTMLElement, state: boolean): void {
    const tokens = new Set(
      (source.getAttribute('aria-details') ?? '').split(/\s+/).filter(Boolean)
    );

    state ? tokens.add(this.id) : tokens.delete(this.id);

    setOrRemoveAttribute(
      source,
      'aria-details',
      tokens.size > 0 ? Array.from(tokens).join(' ') : null
    );
  }

  private _mark(source: HTMLElement): void {
    if (this._marked.has(source)) {
      return;
    }

    this._marked.add(source);
    this._toggleDetails(source, true);
    source.setAttribute(
      'aria-expanded',
      String(this._open && source === this._target)
    );
  }

  private _unmark(source: HTMLElement): void {
    this._marked.delete(source);
    this._toggleDetails(source, false);
    source.removeAttribute('aria-expanded');
  }

  /** Marks the sources that match now, and unmarks the ones that no longer match. */
  private _markSources(): void {
    const sources = new Set(this._allSources());

    for (const source of this._marked) {
      if (!sources.has(source)) {
        this._unmark(source);
      }
    }

    for (const source of sources) {
      this._mark(source);
    }
  }

  private _syncExpanded(previous?: HTMLElement | null): void {
    if (previous && this._marked.has(previous)) {
      previous.setAttribute('aria-expanded', 'false');
    }

    if (this._target) {
      this._mark(this._target);
      this._target.setAttribute('aria-expanded', String(this._open));
    }
  }

  //#endregion

  //#region Position

  private _syncPlacement(): void {
    this.setAttribute('data-placement', this.placement ?? 'bottom-start');
  }

  /** Shows the host in the top layer against the source, or hides it. */
  private _syncPosition(): void {
    const target = this._open && this.isConnected ? this._target : null;

    if (isServer || !target?.isConnected) {
      this._detach();
      return;
    }

    this._syncPlacement();

    this._strategy ??= new NativePositionStrategy(
      createPositionHost({
        placement: () => this.placement,
        offset: () => this.offset,
        arrow: () => (this.withArrow ? (this._arrowRef.value ?? null) : null),
        arrowOffset: () =>
          getAlignedArrowOffset(this.placement ?? 'bottom-start', isLTR(this)),
        open: () => this.open,
      }),
      () => this._dismiss()
    );

    if (this._attached !== target) {
      this._strategy.attach(target, this);
      this._attached = target;
    }

    this._strategy.show();
  }

  private _detach(): void {
    this._strategy?.detach();
    this._strategy?.hide();
    this._attached = null;
  }

  //#endregion

  //#region Open state

  private _emitEvent(name: keyof IgcHoverCardComponentEventMap): boolean {
    return this.emitEvent(name, {
      cancelable: name === 'igcOpening' || name === 'igcClosing',
      detail: this._target ?? undefined,
    });
  }

  /** Commits `open` without ending a transition. */
  private _commitOpen(open: boolean): void {
    if (open === this._open) {
      return;
    }

    this._open = open;

    if (open) {
      this._target = this._defaultSource();
      this._last = this._target;

      // `connectedCallback` adds a card that opens before it connects.
      if (this.isConnected) {
        hintStack.add(this, this._dismissCallback, () => this.source);
      }
    } else {
      hintStack.remove(this);
    }

    this._syncExpanded();
    this._syncPosition();
    this.requestUpdate('open', !open);
  }

  /** Moves the focus from the card to its source, so it does not fall to `<body>`. */
  private _returnFocus(): void {
    const target = this._target;
    const active = getDeepActiveElement();

    if (target && active && containsComposed(this, active)) {
      this._interest.withoutFocusInterest(() => target.focus());
    }
  }

  /** Ends a queued or running hide, so the open card stays. */
  private _keepOpen(): void {
    if (this._open && !this._toggle.requested) {
      this._toggle.cancel();
    }
  }

  private _handleInterest(source: HTMLElement): void {
    this._mark(source);

    if (this._open) {
      source === this._target ? this._keepOpen() : this._moveTo(source, true);
      return;
    }

    // A show for this source is already in progress.
    if (this._toggle.requested && source === this._target) {
      return;
    }

    this._toggle.cancel();
    this._target = source;
    this._toggle.request({
      show: true,
      // Another card is open, so the user scans: no delay.
      withDelay: !hintStack.hasOtherSourceHint(this),
      withEvents: true,
    });
  }

  /** Shows the open card for `source`, with no animation. */
  private _moveTo(source: HTMLElement, withEvents: boolean): void {
    // A move replaces the content, and with it the focused control.
    if (withEvents && this._interest.focusInCard) {
      return;
    }

    this._toggle.cancel();
    const previous = this._target;
    this._target = source;

    if (withEvents && !this._emitEvent('igcOpening')) {
      this._target = previous;
      this.hide().then((closed) => {
        if (closed) {
          this._emitEvent('igcClosed');
        }
      });
      return;
    }

    this._last = source;
    this._syncExpanded(previous);
    this._syncPosition();
    this.requestUpdate();

    if (withEvents) {
      hintStack.showByInterest(this, source);
      this.updateComplete.then(() => {
        if (this._open && this._target === source) {
          this._emitEvent('igcOpened');
        }
      });
    }
  }

  /** Closes the card at once with events, also during a queued hide. */
  private _closeNow(): void {
    if (this._open && !this._toggle.requested) {
      // The `igcClosing` of the queued hide went out already.
      this._dismiss();
      return;
    }

    this._toggle.cancel();
    this._toggle.request({ show: false, withEvents: true });
  }

  /** Closes the card for the `Escape` key or another hint the user shows. */
  private async _dismiss(): Promise<void> {
    this._returnFocus();

    // A queued hide waits for its delay. Close at once instead.
    this._toggle.cancel();

    if (await this._toggle.request({ show: false })) {
      this._emitEvent('igcClosed');
    }
  }

  //#endregion

  //#region Public methods

  /**
   * Shows the card for `source`, or moves the open card there. Without a
   * source, it shows for the current source, else the last one, else the
   * first source in document order.
   *
   * @remarks
   * Bypasses `showDelay` and does not emit events. Resolves with whether the
   * card transitioned to a shown state; a move resolves with `false`.
   */
  public async show(source?: Element): Promise<boolean> {
    const target = source instanceof HTMLElement ? source : null;

    if (this._open) {
      if (target && target !== this._target) {
        this._moveTo(target, false);
      }

      return false;
    }

    if (target) {
      // Replaces a show that waits for its delay.
      this._toggle.cancel();
      this._target = target;
    } else if (!this._toggle.requested) {
      this._target = this._defaultSource();
    }

    return await this._toggle.request({ show: true });
  }

  /**
   * Hides the card. The focus moves to the source if it is in the card.
   *
   * @remarks
   * Bypasses `hideDelay` and does not emit events. Resolves with whether the
   * card transitioned to a hidden state.
   */
  public async hide(): Promise<boolean> {
    this._returnFocus();
    return await this._toggle.request({ show: false });
  }

  /**
   * Shows the card for `source`, or hides it.
   *
   * @remarks
   * Resolves with whether the card transitioned to the opposite state.
   */
  public async toggle(source?: Element): Promise<boolean> {
    return await (this.open ? this.hide() : this.show(source));
  }

  //#endregion

  protected override render() {
    return html`
      <div ${ref(this._baseRef)} part="base">
        <slot></slot>
        ${
          this.withArrow
            ? html`<div ${ref(this._arrowRef)} id="arrow" part="arrow"></div>`
            : nothing
        }
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-hover-card': IgcHoverCardComponent;
  }
}
