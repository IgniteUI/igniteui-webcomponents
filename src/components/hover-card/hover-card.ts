import { html, isServer, LitElement, nothing, type PropertyValues } from 'lit';
import { property } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { EaseOut } from '#animations/easings.js';
import { addAnimationController } from '#animations/player.js';
import { fadeOut } from '#animations/presets/fade/index.js';
import { scaleInCenter } from '#animations/presets/scale/index.js';
import {
  addDelayedToggleController,
  delayProperty,
} from '#internals/controllers/delayed-toggle.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import { coercedProperty } from '#internals/decorators/coerced-property.js';
import { registerComponent } from '#internals/definitions/register.js';
import hintStack from '#internals/hint-stack.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import {
  containsComposed,
  getDeepActiveElement,
  getRoot,
  isLTR,
  toggleIdRef,
} from '#internals/utils/dom.js';
import { createIdGenerator } from '#internals/utils/strings.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import type { PopoverPlacement } from '../popover/popover.js';
import { getAlignedArrowOffset } from '../popover/position/arrow.js';
import { NativePositionStrategy } from '../popover/position/native.js';
import {
  type PopoverPositionHost,
  resolvePlacement,
} from '../popover/position/types.js';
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

/** The inputs of the position strategy. The card flips and hides with its source. */
function createPositionHost(
  card: IgcHoverCardComponent,
  arrow: () => HTMLElement | null
): PopoverPositionHost {
  return {
    get placement() {
      return card.placement;
    },
    get offset() {
      return card.offset;
    },
    get arrow() {
      return arrow();
    },
    get arrowOffset() {
      return getAlignedArrowOffset(resolvePlacement(this), isLTR(card));
    },
    get open() {
      return card.open;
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

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcHoverCardComponent);
  }

  //#region Internal state and properties

  private readonly _baseRef = createRef<HTMLElement>();
  private readonly _arrowRef = createRef<HTMLElement>();
  private readonly _player = addAnimationController(this, this._baseRef);

  private readonly _toggle = addDelayedToggleController(this, {
    player: this._player,
    showAnimation,
    hideAnimation,
    commit: (open) => this._commitOpen(open),
    emit: (name) => this._emitEvent(name),
    anchor: () => this._currentSource,
  });

  private readonly _interest = addHoverCardInterest(this, {
    match: (target) => this._match(target),
    current: () => this._currentSource,
    onInterest: (source) => this._handleInterest(source),
    onCardEnter: () => this._keepOpen(),
    onInterestLost: (immediate) =>
      this._toggle.request({
        show: false,
        withDelay: !immediate,
        withEvents: true,
      }),
    onClose: () => this._closeNow(),
  });

  private readonly _positionHost = createPositionHost(this, () =>
    this.withArrow ? (this._arrowRef.value ?? null) : null
  );

  /** Created on the first show. A server render has no `MutationObserver`. */
  private _strategy?: NativePositionStrategy;

  /**
   * The committed state. The toggle controller commits it through
   * `_commitOpen()`, and the `open` setter ends the transition first.
   */
  private _open = false;

  /** The source of the shown card, or of the show in progress. */
  private _currentSource: HTMLElement | null = null;

  /** The source that the card showed for last. */
  private _lastSource: HTMLElement | null = null;

  /** The sources that have the ARIA of the card. */
  private readonly _marked = new Set<HTMLElement>();

  //#endregion

  //#region Public attributes and properties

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
  @property()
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
  @coercedProperty(delayProperty)
  public showDelay = 600;

  /**
   * The time in milliseconds before the end of the interest closes the card.
   * A negative value is the same as 0.
   *
   * @attr hide-delay
   * @default 200
   */
  @property({ attribute: 'hide-delay', type: Number })
  @coercedProperty(delayProperty)
  public hideDelay = 200;

  /** The source that the card shows for, or `null` while it is closed. */
  public get source(): Element | null {
    return this._open ? this._currentSource : null;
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

  //#region Lit lifecycle methods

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
      this._addHint();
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
    if (this._open && !this._currentSource) {
      this._currentSource = this._defaultSource();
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

      // A source that no longer matches is gone, as one that leaves the DOM.
      const current = this._currentSource;

      if (this._open && current && this._match(current) !== current) {
        this._dismiss();
      }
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

  private _isSource(element: Element | null): element is HTMLElement {
    return element instanceof HTMLElement && !containsComposed(this, element);
  }

  /** The source of `target`: a match of `sources` outside the card, or `null`. */
  private _match(target: EventTarget | null): HTMLElement | null {
    if (!(this.sources && target instanceof Element)) {
      return null;
    }

    try {
      const element = target.closest(this.sources);
      return this._isSource(element) ? element : null;
    } catch {
      // Not a valid selector.
      return null;
    }
  }

  private _allSources(): HTMLElement[] {
    const root = getRoot(this);

    if (!(root && this.sources)) {
      return [];
    }

    try {
      return Array.from(root.querySelectorAll(this.sources)).filter((element) =>
        this._isSource(element)
      );
    } catch {
      return [];
    }
  }

  /**
   * The current source while a show or the open state is in effect, else the
   * last source, else the first in document order.
   */
  private _defaultSource(): HTMLElement | null {
    const current = this._toggle.requested ? this._currentSource : null;

    return (
      (current?.isConnected && current) ||
      (this._lastSource?.isConnected && this._lastSource) ||
      this._allSources()[0] ||
      null
    );
  }

  //#endregion

  //#region ARIA of the sources

  private _mark(source: HTMLElement): void {
    if (this._marked.has(source)) {
      return;
    }

    this._marked.add(source);
    toggleIdRef(source, 'aria-details', this.id, true);
    source.setAttribute(
      'aria-expanded',
      String(this._open && source === this._currentSource)
    );
  }

  private _unmark(source: HTMLElement): void {
    this._marked.delete(source);
    toggleIdRef(source, 'aria-details', this.id, false);
    source.removeAttribute('aria-expanded');
  }

  /**
   * Marks the sources that match now, and unmarks the ones that no longer
   * match or left the root.
   */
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
    const current = this._currentSource;

    if (previous && this._marked.has(previous)) {
      previous.setAttribute('aria-expanded', 'false');
    }

    // A source that the app added after the last scan.
    if (current && this._match(current) === current) {
      this._mark(current);
    }

    if (current && this._marked.has(current)) {
      current.setAttribute('aria-expanded', String(this._open));
    }
  }

  //#endregion

  //#region Position

  private _syncPlacement(): void {
    this.setAttribute('data-placement', resolvePlacement(this._positionHost));
  }

  /** Shows the host in the top layer against the source, or hides it. */
  private _syncPosition(): void {
    const target = this._open && this.isConnected ? this._currentSource : null;

    if (isServer || !target?.isConnected) {
      this._detach();
      return;
    }

    this._syncPlacement();

    this._strategy ??= new NativePositionStrategy(this._positionHost, () =>
      this._dismiss()
    );
    this._strategy.attach(target, this);
    this._strategy.show();
  }

  private _detach(): void {
    this._strategy?.detach();
    this._strategy?.hide();
  }

  //#endregion

  //#region Open state

  private _emitEvent(name: keyof IgcHoverCardComponentEventMap): boolean {
    return this.emitEvent(name, {
      cancelable: name === 'igcOpening' || name === 'igcClosing',
      detail: this._currentSource ?? undefined,
    });
  }

  /** Commits `open` without ending a transition. */
  private _commitOpen(open: boolean): void {
    if (open === this._open) {
      return;
    }

    this._open = open;

    if (open) {
      this._currentSource = this._defaultSource();
      this._lastSource = this._currentSource;

      // `connectedCallback` adds a card that opens before it connects.
      if (this.isConnected) {
        this._addHint();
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
    const target = this._currentSource;
    const active = getDeepActiveElement();

    if (target && active && containsComposed(this, active)) {
      this._interest.withoutFocusInterest(() => target.focus());
    }
  }

  /** Ends a queued or running hide, so the open card stays. */
  private _keepOpen(): void {
    if (this._toggle.hiding) {
      this._toggle.cancel();
    }
  }

  private _handleInterest(source: HTMLElement): void {
    this._markSources();

    if (this._open) {
      source === this._currentSource
        ? this._keepOpen()
        : this._moveTo(source, true);
      return;
    }

    // A show for this source is already in progress.
    if (this._toggle.requested && source === this._currentSource) {
      return;
    }

    this._toggle.cancel();
    this._currentSource = source;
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
    const previous = this._currentSource;
    this._currentSource = source;

    if (withEvents && !this._emitEvent('igcOpening')) {
      this._currentSource = previous;
      this.hide().then((closed) => {
        if (closed) {
          this._emitEvent('igcClosed');
        }
      });
      return;
    }

    this._lastSource = source;
    this._syncExpanded(previous);
    this._syncPosition();
    this.requestUpdate();

    if (withEvents) {
      hintStack.dismissOthers(this, source);
      this.updateComplete.then(() => {
        if (this._open && this._currentSource === source) {
          this._emitEvent('igcOpened');
        }
      });
    }
  }

  /** Closes the card at once with events, also during a queued hide. */
  private _closeNow(): void {
    if (this._toggle.hiding) {
      // The `igcClosing` of the queued hide went out already.
      this._dismiss();
      return;
    }

    this._toggle.cancel();
    this._toggle.request({ show: false, withEvents: true });
  }

  /** Closes the card for the `Escape` key or another hint the user shows. */
  private _dismiss(): Promise<void> {
    this._returnFocus();
    return this._toggle.dismiss();
  }

  private _addHint(): void {
    hintStack.add(
      this,
      () => this._dismiss(),
      () => this.source
    );
  }

  //#endregion

  //#region Public API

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
      if (target && target !== this._currentSource) {
        this._moveTo(target, false);
      }

      return false;
    }

    if (target) {
      // Replaces a show that waits for its delay.
      this._toggle.cancel();
      this._currentSource = target;
    } else if (!this._toggle.requested) {
      this._currentSource = this._defaultSource();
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
