import { html, LitElement, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { map } from 'lit/directives/map.js';
import { range } from 'lit/directives/range.js';
import { styleMap } from 'lit/directives/style-map.js';
import {
  ariaBindings,
  hostAria,
} from '#internals/controllers/aria-projection.js';
import {
  addKeybindings,
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  endKey,
  homeKey,
} from '#internals/controllers/key-bindings.js';
import {
  addSlotController,
  type InferSlotNames,
  type SlotChangeCallbackParameters,
  setSlots,
} from '#internals/controllers/slot.js';
import { coercedProperty } from '#internals/decorators/coerced-property.js';
import { cancelDeferredFocus, deferFocus } from '#internals/deferred-focus.js';
import { registerComponent } from '#internals/definitions/register.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import {
  FormAssociatedMixin,
  reflectReadOnly,
} from '#internals/mixins/forms/associated.js';
import { FormValueNumberTransformers } from '#internals/mixins/forms/form-transformers.js';
import { createFormValueState } from '#internals/mixins/forms/form-value.js';
import { isLTR, pointToFraction } from '#internals/utils/dom.js';
import { bindIf } from '#internals/utils/lit.js';
import {
  asNumber,
  clamp,
  numberOfDecimals,
  roundPrecise,
} from '#internals/utils/math.js';
import { formatString } from '#internals/utils/strings.js';
import { all } from '#themes/rating/themes/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import IgcIconComponent from '../icon/icon.js';
import IgcRatingSymbolComponent from './rating-symbol.js';
import { styles } from './themes/rating.base.css.js';
import { styles as shared } from './themes/shared/rating.common.css.js';

export interface IgcRatingComponentEventMap {
  igcChange: CustomEvent<number>;
  igcHover: CustomEvent<number>;
}

const Slots = setSlots('symbol', 'value-label');

/**
 * A rating component that allows users to view and provide ratings using customizable symbols.
 * It supports fractional values, hover previews, keyboard navigation, single-selection mode,
 * and integrates with forms as a number input.
 *
 * @example
 * ```html
 * <!-- Basic rating -->
 * <igc-rating value="3" max="5" label="Rate this product"></igc-rating>
 * ```
 *
 * @example
 * ```html
 * <!-- Half-star rating with hover preview -->
 * <igc-rating step="0.5" hover-preview value-format="{0} out of {1} stars"></igc-rating>
 * ```
 *
 * @example
 * ```html
 * <!-- Custom symbols via projected rating symbols -->
 * <igc-rating>
 *   <igc-rating-symbol>
 *     <igc-icon name="heart_filled" collection="default"></igc-icon>
 *     <igc-icon name="heart_outlined" collection="default" slot="empty"></igc-icon>
 *   </igc-rating-symbol>
 *   <igc-rating-symbol>
 *     <igc-icon name="heart_filled" collection="default"></igc-icon>
 *     <igc-icon name="heart_outlined" collection="default" slot="empty"></igc-icon>
 *   </igc-rating-symbol>
 * </igc-rating>
 * ```
 *
 * @element igc-rating
 *
 * @slot symbol - Slot for projecting custom rating symbol elements. When used, the number of symbols determines the `max` value.
 * @slot value-label - Renders content after the symbols, such as the value as text.
 *
 * @fires igcChange - Emitted when the user changes the value.
 * @fires igcHover - Emitted when the pointer moves to a new value over the symbols while `hoverPreview` is set.
 *
 * @csspart base - The main wrapper which holds the symbols and the value label.
 * @csspart label - The label of the rating.
 * @csspart value-label - The wrapper of the `value-label` slot.
 * @csspart symbols - A wrapper for all rating symbols.
 * @csspart symbol - The part of the encapsulated default symbol.
 * @csspart full - The part of the encapsulated full symbols.
 * @csspart empty - The part of the encapsulated empty symbols.
 *
 * @cssproperty --symbol-size - The size of the symbols.
 * @cssproperty --symbol-full-color - The color of the filled symbol.
 * @cssproperty --symbol-empty-color - The color of the empty symbol.
 * @cssproperty --symbol-full-filter - The filter(s) applied to projected full symbols, other than icons, when the rating is disabled.
 * @cssproperty --symbol-empty-filter - The filter(s) applied to projected empty symbols, other than icons, when the rating is disabled.
 *
 * @cssstate ig-invalid - Set while the control shows its invalid state, that is while `invalid` returns `true`.
 */
export default class IgcRatingComponent extends FormAssociatedMixin(
  EventEmitterMixin<IgcRatingComponentEventMap>(LitElement)
) {
  public static readonly tagName = 'igc-rating';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcRatingComponent,
      IgcIconComponent,
      IgcRatingSymbolComponent
    );
  }

  //#region Internal state and properties

  protected readonly _slots = addSlotController(this, {
    slots: Slots,
    onChange: this._handleSlotChange,
  });

  protected override readonly _formValue = createFormValueState(this, {
    initialValue: 0,
    transformers: FormValueNumberTransformers,
  });

  private _symbols: IgcRatingSymbolComponent[] = [];

  @query('[part="symbols"]', true)
  private readonly _symbolsContainer!: HTMLElement;

  @query('[part="base"]', true)
  private readonly _base!: HTMLElement;

  @state()
  private _hoverValue = -1;

  @state()
  private _hoverState = false;

  private get _isInteractive(): boolean {
    return !(this.readOnly || this.disabled);
  }

  private get _hasProjectedSymbols(): boolean {
    return this._symbols.length > 0;
  }

  private get _valueText(): string {
    return this.valueFormat
      ? formatString(this.valueFormat, this.value, this.max)
      : `${this.value} of ${this.max}`;
  }

  //#endregion

  //#region Public attributes and properties

  /**
   * The maximum value for the rating.
   *
   * With projected symbols, the maximum value is the number of symbols. A
   * maximum below the value also lowers the value.
   *
   * @attr max
   * @default 5
   */
  @property({ type: Number })
  @coercedProperty<number, IgcRatingComponent>({
    transform: ({ value, host }) =>
      host._hasProjectedSymbols
        ? host._symbols.length
        : Math.max(0, asNumber(value)),
    onChange: ({ value, host }) => {
      if (value < host.value) {
        host.value = value;
      }
    },
  })
  public max = 5;

  /**
   * The minimum value change allowed.
   *
   * Valid values are in the interval between 0.001 and 1 inclusive.
   * The component clamps a value outside of the interval to the closest bound.
   * In single selection mode, the step is always 1.
   *
   * @attr step
   * @default 1
   */
  @property({ type: Number })
  @coercedProperty<number, IgcRatingComponent>({
    transform: ({ value, host }) =>
      host.single ? 1 : clamp(asNumber(value, 1), 0.001, 1),
  })
  public step = 1;

  /**
   * The label of the control.
   * @attr label
   */
  @property()
  public label?: string;

  /**
   * The format of the `aria-valuetext` of the rating. `{0}` stands for the
   * value and `{1}` for the maximum value.
   *
   * Use it for screen readers and for localization.
   * @attr value-format
   */
  @property({ attribute: 'value-format' })
  public valueFormat?: string;

  /* @tsTwoWayProperty(true, "igcChange", "detail", false) */
  /**
   * The value of the rating, clamped between 0 and `max`.
   *
   * @attr value
   * @default 0
   */
  @property({ type: Number })
  public set value(number: number) {
    const value = asNumber(number);
    this._formValue.setValueAndFormState(
      this.hasUpdated ? clamp(value, 0, this.max) : Math.max(value, 0)
    );
  }

  public get value(): number {
    return this._formValue.value;
  }

  /* blazorCSSuppress */
  /**
   * The default value of the control. A form reset restores the value to it.
   * While the value is unchanged since the start or the last form reset, a
   * new default also sets the value. The `value` attribute also sets it.
   */
  public override set defaultValue(value: number) {
    super.defaultValue = value;
  }

  public override get defaultValue(): number {
    return this._formValue.defaultValue;
  }

  /**
   * Whether to show a preview of the value when hovering over the symbols.
   *
   * @attr hover-preview
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'hover-preview' })
  public hoverPreview = false;

  /**
   * Whether the rating is read-only. A read-only rating shows its value but
   * ignores user input.
   *
   * @attr readonly
   * @reflect
   * @default false
   */
  @property({ type: Boolean, attribute: 'readonly' })
  @coercedProperty(reflectReadOnly)
  public readOnly = false;

  /**
   * Whether only the symbol at the value is full, instead of all symbols up
   * to it. It also sets `step` to 1 and rounds the value up.
   *
   * @attr single
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  @coercedProperty<boolean, IgcRatingComponent>({
    transform: ({ value }) => Boolean(value),
    onChange: ({ value, host }) => {
      if (value) {
        host.step = 1;
        host.value = Math.ceil(host.value);
      }
    },
  })
  public single = false;

  /**
   * Whether to reset the rating when the user selects the same value.
   *
   * @attr allow-reset
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'allow-reset' })
  public allowReset = false;

  //#endregion

  //#region Lit lifecycle hooks

  constructor() {
    super();

    addThemingController(this, all);

    const stepBy = (direction: number) =>
      this._emitValueUpdate(this.value + direction * this.step);

    addKeybindings(this, {
      skip: () => !this._isInteractive,
      bindingDefaults: { repeat: true },
    })
      .set(arrowUp, () => stepBy(1))
      .set(arrowRight, () => stepBy(isLTR(this) ? 1 : -1))
      .set(arrowDown, () => stepBy(-1))
      .set(arrowLeft, () => stepBy(isLTR(this) ? -1 : 1))
      .set(homeKey, () => this._emitValueUpdate(this.step))
      .set(endKey, () => this._emitValueUpdate(this.max));
  }

  protected override firstUpdated(): void {
    // The value can come before `max`, so the first update clamps it again.
    this._writeFrom('normalize', () =>
      this._formValue.setValueAndFormState(clamp(this.value, 0, this.max))
    );
  }

  protected override updated(): void {
    if (this._hasProjectedSymbols) {
      this._updateProjectedSymbols();
    }
  }

  //#endregion

  //#region Event handlers

  private _handleClick({ clientX }: PointerEvent): void {
    const value = this._calcNewValue(clientX);
    const sameValue = this.value === value;

    if (this.allowReset && sameValue) {
      this._emitValueUpdate(0);
    } else if (!sameValue) {
      this._emitValueUpdate(value);
    }
  }

  private _handlePointerMove({ clientX }: PointerEvent): void {
    const value = this._calcNewValue(clientX);

    if (this._hoverValue !== value) {
      // `pointermove` fires often, so emit only on a value change.
      this._hoverValue = value;
      this.emitEvent('igcHover', { detail: this._hoverValue });
    }
  }

  private _handleSlotChange({
    slot,
  }: SlotChangeCallbackParameters<InferSlotNames<typeof Slots>>): void {
    if (slot === 'symbol') {
      this._symbols = this._slots.getAssignedElements('symbol', {
        selector: IgcRatingSymbolComponent.tagName,
      });

      if (this._hasProjectedSymbols) {
        this.max = this._symbols.length;
      }
    }
  }

  /** Focuses the rating, as a native range input label does. */
  protected override _handleLabelActivation(): void {
    this.focus();
  }

  private _handleHoverEnabled(): void {
    this._hoverState = true;
  }

  private _handleHoverDisabled(): void {
    this._hoverState = false;
    this._hoverValue = -1;
  }

  //#endregion

  //#region Private methods

  private _emitValueUpdate(next: number): void {
    const clamped = clamp(this._normalize(next), 0, this.max);

    if (clamped !== this.value) {
      this._commitValue(clamped, 'igcChange');
    } else {
      this._setTouchedState();
    }
  }

  /** Only the pointer handlers of the symbols container call it. */
  private _calcNewValue(x: number): number {
    const fraction = pointToFraction(this._symbolsContainer, x, isLTR(this));

    return clamp(this._ceilToStep(this.max * fraction), this.step, this.max);
  }

  /** Rounds a value up to the next multiple of the step. */
  private _ceilToStep(value: number): number {
    return roundPrecise(
      Math.ceil(value / this.step) * this.step,
      numberOfDecimals(this.step)
    );
  }

  /**
   * Removes the floating point noise of the step arithmetic. Keeps the decimals
   * of the value and of the step.
   */
  private _normalize(value: number): number {
    return roundPrecise(
      value,
      numberOfDecimals(this.value) + numberOfDecimals(this.step)
    );
  }

  private _updateProjectedSymbols(): void {
    const ltr = isLTR(this);
    const partFull = '[part="symbol full"]';
    const partEmpty = '[part="symbol empty"]';

    for (const [i, symbol] of this._symbols.entries()) {
      const full = symbol.renderRoot.querySelector<HTMLElement>(partFull);
      const empty = symbol.renderRoot.querySelector<HTMLElement>(partEmpty);
      const { forward, backward } = this._clipSymbol(i, ltr);

      if (full) {
        full.style.clipPath = forward;
      }

      if (empty) {
        empty.style.clipPath = backward;
      }
    }
  }

  private _clipSymbol(index: number, ltr: boolean) {
    const value = this._hoverState ? this._hoverValue : this.value;
    const progress = index + 1 - value;
    const exclusive = progress === 0 ? 0 : 1;
    const selection = this.single ? exclusive : progress;
    const full = clamp(selection * 100, 0, 100);
    const empty = clamp((1 - selection) * 100, 0, 100);

    return ltr
      ? { forward: `inset(0 ${full}% 0 0)`, backward: `inset(0 0 0 ${empty}%)` }
      : {
          forward: `inset(0 0 0 ${full}%)`,
          backward: `inset(0 ${empty}% 0 0)`,
        };
  }

  //#endregion

  //#region Public methods

  /**
   * Increments the value of the control by `n` steps multiplied by the
   * step factor.
   */
  public stepUp(n = 1): void {
    this.value = this._normalize(this.value + n * this.step);
  }

  /**
   * Decrements the value of the control by `n` steps multiplied by
   * the step factor.
   */
  public stepDown(n = 1): void {
    this.value = this._normalize(this.value - n * this.step);
  }

  /* alternateName: focusComponent */
  /** Sets focus on the rating. A disabled rating does not take the focus. */
  public override focus(options?: FocusOptions): void {
    if (!this.disabled) {
      this._base?.focus(options);
      deferFocus(this, options);
    }
  }

  /* alternateName: blurComponent */
  /** Removes focus from the rating. */
  public override blur(): void {
    cancelDeferredFocus(this);
    this._base?.blur();
  }

  //#endregion

  private _renderSymbols() {
    const ltr = isLTR(this);

    return map(range(this.max), (i) => {
      const { forward, backward } = this._clipSymbol(i, ltr);

      return html`
        <igc-rating-symbol exportparts="symbol, full, empty">
          <igc-icon
            collection="default"
            name="star_filled"
            style=${styleMap({ clipPath: forward })}
          ></igc-icon>
          <igc-icon
            collection="default"
            name="star_outlined"
            style=${styleMap({ clipPath: backward })}
            slot="empty"
          ></igc-icon>
        </igc-rating-symbol>
      `;
    });
  }

  protected override render() {
    const hoverActive = this.hoverPreview && this._isInteractive;
    const valueLabelHidden = !this._slots.hasAssignedNodes('value-label', true);
    // `_symbols` waits for the slot change. The query sees the projected
    // symbols in the first render, so no default symbols render and go away.
    const hasProjectedSymbols = this._slots.hasAssignedElements('symbol', {
      selector: IgcRatingSymbolComponent.tagName,
    });

    return html`
      <label part="label" id="rating-label" ?hidden=${!this.label}
        >${this.label}</label
      >
      <div
        ${ariaBindings(
          hostAria(this, {
            ownLabel: Boolean(this.label) && 'rating-label',
          })
        )}
        part="base"
        role="slider"
        tabindex=${this.disabled ? -1 : 0}
        aria-valuemin="0"
        aria-valuenow=${this.value}
        aria-valuemax=${this.max}
        aria-valuetext=${this._valueText}
        aria-disabled=${this.disabled}
        aria-readonly=${this.readOnly}
      >
        <div
          aria-hidden="true"
          part="symbols"
          @click=${bindIf(this._isInteractive, this._handleClick)}
          @pointerenter=${bindIf(hoverActive, this._handleHoverEnabled)}
          @pointerleave=${bindIf(hoverActive, this._handleHoverDisabled)}
          @pointercancel=${bindIf(hoverActive, this._handleHoverDisabled)}
          @pointermove=${bindIf(hoverActive, this._handlePointerMove)}
        >
          <slot name="symbol">
            ${hasProjectedSymbols ? nothing : this._renderSymbols()}
          </slot>
        </div>
        <label part="value-label" ?hidden=${valueLabelHidden}>
          <slot name="value-label"></slot>
        </label>
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-rating': IgcRatingComponent;
  }
}
