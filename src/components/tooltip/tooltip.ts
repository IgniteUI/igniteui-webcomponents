import { TooltipResourceStringsEN } from 'igniteui-i18n-core';
import { html, LitElement, nothing, type PropertyValues } from 'lit';
import { property, query } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { EaseOut } from '#animations/easings.js';
import { addAnimationController } from '#animations/player.js';
import { fadeOut } from '#animations/presets/fade/index.js';
import { scaleInCenter } from '#animations/presets/scale/index.js';
import { addInternalsController } from '#internals/controllers/internals.js';
import {
  addSlotController,
  DefaultSlot,
  setSlots,
} from '#internals/controllers/slot.js';
import {
  coercedProperty,
  type CoercedPropertyConfig,
} from '#internals/decorators/coerced-property.js';
import { registerComponent } from '#internals/definitions/register.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { I18nMixin } from '#internals/mixins/i18n.js';
import { partMap } from '#internals/part-map.js';
import { type CancelTimer, startTimeout } from '#internals/timing.js';
import { isLTR } from '#internals/utils/dom.js';
import { asNumber } from '#internals/utils/math.js';
import { all } from '#themes/tooltip/themes/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import IgcIconComponent from '../icon/icon.js';
import IgcPopoverComponent, {
  type PopoverPlacement,
} from '../popover/popover.js';
import type { PopoverScrollStrategy, TooltipRect } from '../types.js';
import { addTooltipController } from './controller.js';
import { styles as shared } from './themes/shared/tooltip.common.css.js';
import { styles } from './themes/tooltip.base.css.js';

const Slots = setSlots('close-button');

export interface IgcTooltipComponentEventMap {
  igcOpening: CustomEvent<void>;
  igcOpened: CustomEvent<void>;
  igcClosing: CustomEvent<void>;
  igcClosed: CustomEvent<void>;
}

/** Additional offset applied to the arrow element for aligned placements. */
const ARROW_OFFSET = 8;

const showAnimation = scaleInCenter({ duration: 150, easing: EaseOut.Quad });
const hideAnimation = fadeOut({ duration: 75, easing: EaseOut.Sine });

type TooltipStateOptions = {
  show: boolean;
  withDelay?: boolean;
  withEvents?: boolean;
};

const i18n = {
  defaultEN: TooltipResourceStringsEN,
};

/**
 * Shows supplementary information about an element when the user interacts with it, for example on hover or focus.
 * It supports custom placement, delays, a sticky mode and animations.
 *
 * @element igc-tooltip
 *
 * @slot - The content of the tooltip. Replaces the `message` text.
 * @slot close-button - Slot for custom sticky-mode close action (e.g., an icon/button).
 *
 * @csspart base - The wrapping container of the tooltip content.
 * @csspart simple-text - Added to the base part when the tooltip shows the `message` text, not slotted content.
 * @csspart close-button - The default sticky-mode close button.
 *
 * @fires igcOpening - Emitted before the tooltip opens on a user interaction. Can be canceled to prevent opening.
 * @fires igcOpened - Emitted after the tooltip opens on a user interaction and is visible.
 * @fires igcClosing - Emitted before the tooltip closes on a user interaction. Can be canceled to prevent closing.
 *   Not emitted for the `Escape` key.
 * @fires igcClosed - Emitted after the tooltip closes on a user interaction and is no longer visible.
 */
export default class IgcTooltipComponent extends I18nMixin(
  EventEmitterMixin<IgcTooltipComponentEventMap>(LitElement),
  i18n
) {
  public static readonly tagName = 'igc-tooltip';
  public static override styles = [componentBase, styles, shared];

  /** Shared config for the delay properties - a negative delay is no delay. */
  private static readonly _delay: CoercedPropertyConfig<
    number,
    IgcTooltipComponent
  > = {
    transform: ({ value }) => Math.max(0, asNumber(value)),
  };

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcTooltipComponent,
      IgcPopoverComponent,
      IgcIconComponent
    );
  }

  private readonly _controller = addTooltipController(this, {
    onShow: () => this._showOnInteraction(),
    onHide: () => this._hideOnInteraction(),
    onEscape: () => this._hideOnEscape(),
    onClick: () => this._cancelTransition(),
    onReset: () => this._cancelTransition(false),
  });

  private readonly _containerRef = createRef<HTMLElement>();
  private readonly _player = addAnimationController(this, this._containerRef);
  private readonly _slots = addSlotController(this, {
    slots: Slots,
  });

  private _anchorChanged = false;

  /** The queued, not yet committed transition, if a delay is in effect. */
  private _pending?: {
    cancel: CancelTimer;
    resolve: (value: boolean) => void;
  };

  /** A commit that finishes with a stale id has been superseded. */
  private _transitionId = 0;

  /** Whether a commit animates. The application can also set `inert`. */
  private _animating = false;

  /**
   * The state the tooltip moves to. A show commits `open` first, so that the
   * popover renders. A hide commits it after the animation ends.
   */
  private _requestedState = false;

  @query('igc-popover', true)
  private readonly _popover!: IgcPopoverComponent;

  @query('#arrow')
  private readonly _arrowElement!: HTMLElement;

  /** Removing the `placement` attribute sets `null`. */
  private get _placement(): PopoverPlacement {
    return this.placement ?? 'bottom';
  }

  private get _arrowOffset(): number {
    const [side, alignment] = this._placement.split('-');

    if (!alignment) {
      return 0;
    }

    const offset = alignment === 'start' ? -ARROW_OFFSET : ARROW_OFFSET;
    const isHorizontal = side === 'left' || side === 'right';

    // Only the vertical placements follow the writing direction.
    return isHorizontal || isLTR(this) ? offset : -offset;
  }

  /**
   * Whether the consumer slotted content. The query does not flatten, because a
   * flattened query also reports the fallback `message`.
   */
  private get _hasProjectedContent(): boolean {
    return (
      this._slots.hasAssignedElements(DefaultSlot) ||
      this._slots.getAssignedText(DefaultSlot) !== ''
    );
  }

  /**
   * Whether the tooltip is showing.
   *
   * @attr open
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public set open(value: boolean) {
    const state = Boolean(value);

    // Only a change ends a queued or running transition.
    if (state !== this.open) {
      this._cancelTransition(state);
    }
  }

  public get open(): boolean {
    return this._controller.open;
  }

  /**
   * Whether to render an arrow indicator for the tooltip.
   *
   * @attr with-arrow
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'with-arrow' })
  public withArrow = false;

  /**
   * The offset of the tooltip from the anchor in pixels.
   *
   * @attr offset
   * @default 6
   */
  @property({ type: Number })
  public offset = 6;

  /**
   * Where to place the tooltip relative to its anchor element.
   *
   * @attr placement
   * @default bottom
   */
  @property()
  public placement: PopoverPlacement = 'bottom';

  /**
   * The behavior of the tooltip when an ancestor scroll container scrolls.
   *
   * If the value is `hide`, the tooltip hides while the anchor is fully out
   * of view. `hide` is the default value.
   *
   * If the value is `scroll`, the tooltip stays visible and anchored.
   *
   * If the value is `close`, the tooltip closes on each scroll, also in
   * sticky mode. The `Escape` key also closes a sticky tooltip.
   * @attr scroll-strategy
   */
  @property({ attribute: 'scroll-strategy' })
  public scrollStrategy: PopoverScrollStrategy = 'hide';

  /**
   * An element instance or an IDREF to use as the anchor for the tooltip.
   *
   * @remarks
   * An IDREF must point to an element in the DOM root of the tooltip.
   * For an element in another root, pass the element reference instead.
   *
   * @attr anchor
   */
  @property()
  @coercedProperty<Element | string | undefined, IgcTooltipComponent>({
    // `onChange` runs for each set of an object, so compare the identity.
    onChange: ({ host, value, previous }) => {
      if (value !== previous) {
        host._anchorChanged = true;
      }
    },
  })
  public anchor?: Element | string = undefined;

  /**
   * The anchor events that show the tooltip.
   * A list of event names, separated by commas or spaces.
   *
   * @attr show-triggers
   * @default pointerenter,focusin
   */
  @property({ attribute: 'show-triggers' })
  public set showTriggers(value: string) {
    this._controller.showTriggers = value;
  }

  public get showTriggers(): string {
    return this._controller.showTriggers;
  }

  /**
   * The anchor events that hide the tooltip.
   * A list of event names, separated by commas or spaces.
   *
   * @attr hide-triggers
   * @default pointerleave,click,focusout
   */
  @property({ attribute: 'hide-triggers' })
  public set hideTriggers(value: string) {
    this._controller.hideTriggers = value;
  }

  public get hideTriggers(): string {
    return this._controller.hideTriggers;
  }

  /**
   * The time in milliseconds before a show trigger opens the tooltip.
   * A negative value is the same as 0.
   *
   * @attr show-delay
   * @default 200
   */
  @property({ attribute: 'show-delay', type: Number })
  @coercedProperty(IgcTooltipComponent._delay)
  public showDelay = 200;

  /**
   * The time in milliseconds before a hide trigger closes the tooltip.
   * A negative value is the same as 0.
   *
   * @attr hide-delay
   * @default 300
   */
  @property({ attribute: 'hide-delay', type: Number })
  @coercedProperty(IgcTooltipComponent._delay)
  public hideDelay = 300;

  /**
   * The plain-text content of the tooltip. Slotted content replaces it.
   *
   * @attr message
   */
  @property()
  public message = '';

  /**
   * Whether the tooltip stays visible until the user closes it with the close button or the `Escape` key.
   *
   * @attr sticky
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public sticky = false;

  constructor() {
    super();
    addThemingController(this, all);

    addInternalsController(this, {
      initialARIA: {
        role: 'tooltip',
        ariaAtomic: 'true',
        ariaLive: 'polite',
      },
      aria: () => ({ role: this.sticky ? 'status' : 'tooltip' }),
    });
  }

  protected override firstUpdated(): void {
    if (this.open) {
      this.updateComplete.then(() => {
        this._player.playExclusive(showAnimation);
      });
    }
  }

  protected override updated(changedProperties: PropertyValues<this>): void {
    // The render creates the arrow, so the popover gets it after the render.
    if (changedProperties.has('withArrow')) {
      this._popover.arrow = this.withArrow ? this._arrowElement : null;
    }
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    this._applyPendingAnchor();
    super.update(changedProperties);
  }

  /** Applies a pending `anchor` change, so that a later `show(target)` wins over it. */
  private _applyPendingAnchor(): void {
    if (this._anchorChanged) {
      this._anchorChanged = false;
      this._controller.resolveAnchor(this.anchor);
    }
  }

  private _emitEvent(name: keyof IgcTooltipComponentEventMap): boolean {
    return this.emitEvent(name, {
      cancelable: name === 'igcOpening' || name === 'igcClosing',
    });
  }

  /**
   * Cancels the queued or running transition, resolves a delayed one with
   * `false` and stops its animation. The caller settles the state.
   */
  private _abortTransition(): void {
    this._transitionId++;

    this._pending?.cancel();
    this._pending?.resolve(false);
    this._pending = undefined;

    if (this._animating) {
      this._animating = false;
      this._player.cancelAll();
      this.inert = false;
    }
  }

  /** Commits `open` without ending a transition. */
  private _commitOpen(value: boolean): void {
    const previous = this.open;
    this._controller.open = value;
    this.requestUpdate('open', previous);
  }

  /**
   * Drops a queued or running transition and settles on `state`, by default
   * the committed state.
   */
  private _cancelTransition(state = this.open): void {
    this._abortTransition();
    this._requestedState = state;

    if (this.open !== state) {
      this._commitOpen(state);
    }
  }

  /** Animates to `show`. Gives `false` when a newer transition supersedes it. */
  private async _commitTransition(
    show: boolean,
    withEvents: boolean,
    id: number
  ): Promise<boolean> {
    if (show) {
      this._commitOpen(true);
    }

    // Ignore interactions during the animation. This stops a show/hide loop
    // when the popover overlaps its anchor.
    this.inert = true;
    this._animating = true;

    const animationComplete = await this._player.playExclusive(
      show ? showAnimation : hideAnimation
    );

    // Superseded while animating - the newer transition owns the state now.
    if (id !== this._transitionId) {
      return false;
    }

    this._animating = false;
    this.inert = false;
    this._commitOpen(show);

    if (animationComplete && withEvents) {
      this._emitEvent(show ? 'igcOpened' : 'igcClosed');
    }

    return animationComplete;
  }

  private async _applyTooltipState({
    show,
    withDelay = false,
    withEvents = false,
  }: TooltipStateOptions): Promise<boolean> {
    if (show === this._requestedState) {
      return false;
    }

    const queued = this._pending;

    this._abortTransition();
    this._requestedState = show;

    // A queued transition only delays a state that the tooltip already has.
    if (queued && show === this.open) {
      return false;
    }

    const id = this._transitionId;
    const allowed =
      !withEvents || this._emitEvent(show ? 'igcOpening' : 'igcClosing');

    // A handler that changed `open` took over.
    if (id !== this._transitionId) {
      return false;
    }

    // Vetoed. The first guard proves the state was `!show`.
    if (!allowed) {
      this._cancelTransition(!show);
      return false;
    }

    if (!withDelay) {
      return this._commitTransition(show, withEvents, id);
    }

    return new Promise<boolean>((resolve) => {
      const cancel = startTimeout(
        this,
        () => {
          this._pending = undefined;
          this._commitTransition(show, withEvents, id).then(resolve);
        },
        show ? this.showDelay : this.hideDelay
      );

      this._pending = { cancel, resolve };
    });
  }

  /**
   * Shows the tooltip if not already showing.
   * If a target is provided, sets it as a transient anchor.
   *
   * @remarks
   * Bypasses `showDelay` and does not emit `igcOpening`/`igcOpened`.
   * Resolves with whether the tooltip transitioned to a shown state.
   */
  public async show(target?: Element | string): Promise<boolean> {
    this._applyPendingAnchor();

    if (target) {
      this._cancelTransition();
      this._controller.setAnchor(target, true);
    }

    return await this._applyTooltipState({ show: true });
  }

  /**
   * Shows the tooltip at a point or against a rectangle, in viewport
   * coordinates, for example at the `clientX` and `clientY` of a pointer event.
   * Without `width` and `height`, the rectangle is a point.
   *
   * @remarks
   * A call while the tooltip shows at a rectangle moves it, with no animation.
   * The rectangle has no show or hide triggers and no ARIA relation, and the
   * pointer on the tooltip does not hide it. `hide()`, the `Escape` key and the
   * `close` scroll strategy close it. After it closes, the `anchor` applies
   * again.
   * Bypasses `showDelay` and does not emit `igcOpening`/`igcOpened`.
   * Resolves with whether the tooltip transitioned to a shown state.
   */
  public async showAt(rect: TooltipRect): Promise<boolean> {
    // A JavaScript caller can pass no rectangle. Show at 0,0, do not throw.
    this._controller.setRect({
      x: asNumber(rect?.x),
      y: asNumber(rect?.y),
      width: Math.max(0, asNumber(rect?.width)),
      height: Math.max(0, asNumber(rect?.height)),
    });

    return await this._applyTooltipState({ show: true });
  }

  /**
   * Hides the tooltip if not already hidden.
   *
   * @remarks
   * Bypasses `hideDelay` and does not emit `igcClosing`/`igcClosed`.
   * Resolves with whether the tooltip transitioned to a hidden state.
   */
  public async hide(): Promise<boolean> {
    return await this._applyTooltipState({ show: false });
  }

  /**
   * Toggles the tooltip between shown/hidden state.
   *
   * @remarks
   * Resolves with whether the tooltip transitioned to the opposite state.
   */
  public async toggle(): Promise<boolean> {
    return await (this.open ? this.hide() : this.show());
  }

  private _showOnInteraction(): void {
    this._cancelTransition();
    this._applyTooltipState({ show: true, withDelay: true, withEvents: true });
  }

  private _hideOnInteraction(): void {
    if (!this.sticky) {
      this._applyTooltipState({
        show: false,
        withDelay: true,
        withEvents: true,
      });
    }
  }

  /** Closes the tooltip with events. Ignores `hideDelay` and `sticky`. */
  private _hideImmediately(): void {
    this._applyTooltipState({ show: false, withEvents: true });
  }

  private async _hideOnEscape(): Promise<void> {
    // `hide()` is silent, so announce the close here - if there was one.
    if (await this.hide()) {
      this._emitEvent('igcClosed');
    }
  }

  protected override render() {
    const hasContent = this._hasProjectedContent;
    // Whitespace text is slotted too, and hides the fallback `message`.
    const whitespaceOnly =
      !hasContent && this._slots.hasAssignedNodes(DefaultSlot);
    const parts = {
      base: true,
      'simple-text': !hasContent,
    };

    return html`
      <igc-popover
        .inert=${!this.open}
        .placement=${this._placement}
        .offset=${this.offset}
        .anchor=${this._controller.anchor ?? undefined}
        .anchorRect=${this._controller.rect}
        .arrowOffset=${this._arrowOffset}
        .scrollStrategy=${this.scrollStrategy}
        ?open=${this.open}
        flip
        @igcPopoverScrollClose=${this._hideImmediately}
      >
        <div ${ref(this._containerRef)} part=${partMap(parts)}>
          <slot>${this.message}</slot>
          ${whitespaceOnly ? this.message : nothing}
          ${
            this.sticky
              ? html`
                  <slot name="close-button" @click=${this._hideImmediately}>
                    <button
                      type="button"
                      part="close-button"
                      aria-label=${this.resourceStrings.tooltip_close}
                    >
                      <igc-icon
                        name="input_clear"
                        collection="default"
                        aria-hidden="true"
                      ></igc-icon>
                    </button>
                  </slot>
                `
              : nothing
          }
          ${this.withArrow ? html`<div id="arrow"></div>` : nothing}
        </div>
      </igc-popover>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-tooltip': IgcTooltipComponent;
  }
}
