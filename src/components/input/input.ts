import { html } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { addSettingMotion } from '#animations/instant.js';
import { ariaBindings } from '#internals/controllers/aria-projection.js';
import { addSlotController, setSlots } from '#internals/controllers/slot.js';
import {
  coercedProperty,
  type CoercedPropertyConfig,
} from '#internals/decorators/coerced-property.js';
import { registerComponent } from '#internals/definitions/register.js';
import { reflectReadOnly } from '#internals/mixins/forms/associated.js';
import { createFormValueState } from '#internals/mixins/forms/form-value.js';
import { partMap } from '#internals/part-map.js';
import { hasNegativeTabIndex } from '#internals/utils/dom.js';
import { bindIf } from '#internals/utils/lit.js';
import { all } from '#themes/input/themes/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import type {
  InputType,
  RangeTextSelectMode,
  SelectionRangeDirection,
} from '../types.js';
import IgcValidationContainerComponent from '../validation-container/validation-container.js';
import { IgcInputBaseComponent } from './input-base.js';
import { styles } from './themes/input.base.css.js';
import { styles as shared } from './themes/shared/input.common.css.js';
import { numberValidators, stringValidators } from './validators.js';

const Slots = setSlots(
  'prefix',
  'suffix',
  'helper-text',
  'value-missing',
  'type-mismatch',
  'pattern-mismatch',
  'too-long',
  'too-short',
  'range-overflow',
  'range-underflow',
  'step-mismatch',
  'custom-error',
  'invalid'
);

/**
 * A single-line text field to enter and edit data. It supports prefix and
 * suffix content, helper text, form integration and built-in validation.
 *
 * @element igc-input
 *
 * @slot prefix - Renders content before the input.
 * @slot suffix - Renders content after the input.
 * @slot helper-text - Renders content below the input.
 * @slot value-missing - Renders content when the required validation fails.
 * @slot type-mismatch - Renders content when the url/email type validation fails.
 * @slot pattern-mismatch - Renders content when the pattern validation fails.
 * @slot too-long - Renders content when the maxlength validation fails.
 * @slot too-short - Renders content when the minlength validation fails.
 * @slot range-overflow - Renders content when the max validation fails.
 * @slot range-underflow - Renders content when the min validation fails.
 * @slot step-mismatch - Renders content when the step validation fails.
 * @slot custom-error - Renders content when a custom message is set with `setCustomValidity()`.
 * @slot invalid - Renders content when the component is in invalid state (validity.valid = false).
 *
 * @fires igcInput - Emitted when the control input receives user input.
 * @fires igcChange - Emitted when the value of the control is committed.
 *
 * @csspart container - The main wrapper that holds all main input elements.
 * @csspart input - The native input element.
 * @csspart label - The native label element.
 * @csspart prefix - The prefix wrapper.
 * @csspart suffix - The suffix wrapper.
 * @csspart helper-text - The helper text wrapper.
 * @csspart prefixed - Added to the container and the input when an element that is not hidden is in the prefix slot.
 * @csspart suffixed - Added to the container and the input when an element that is not hidden is in the suffix slot.
 * @csspart filled - Added to the container and the input when the control has a value.
 * @csspart labelled - Added to the container in the material theme when the control has a label.
 * @csspart start - The wrapper of the prefix in the material theme.
 * @csspart notch - The wrapper of the label in the material theme.
 * @csspart filler - The outline segment between the notch and the end in the material theme.
 * @csspart end - The wrapper of the suffix in the material theme.
 *
 * @cssproperty --ig-helper-min-lines - The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`.
 *
 * @cssstate ig-invalid - Set while the control shows its invalid state, that is while `invalid` returns `true`.
 */
export default class IgcInputComponent extends IgcInputBaseComponent {
  public static readonly tagName = 'igc-input';
  public static override styles = [componentBase, styles, shared];

  /** Shared config for the constraint properties - a change revalidates. */
  private static readonly _revalidate: CoercedPropertyConfig<
    unknown,
    IgcInputComponent
  > = {
    onChange: ({ host }) => host._validate(),
  };

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcInputComponent, IgcValidationContainerComponent);
  }

  protected override readonly _themes = addThemingController(this, all);

  protected override readonly _slots = addSlotController(this, {
    slots: Slots,
  });

  protected override readonly _formValue = createFormValueState(this, {
    initialValue: '',
  });

  protected override get __validators() {
    return this.type !== 'number' ? stringValidators : numberValidators;
  }

  protected override get _blocksImplicitSubmission(): boolean {
    return true;
  }

  /* @tsTwoWayProperty(true, "igcChange", "detail", false) */
  /**
   * The value of the control.
   * @attr
   */
  @property()
  public set value(value: string) {
    this._formValue.setValueAndFormState(value);
  }

  public get value(): string {
    return this._formValue.value;
  }

  /* blazorCSSuppress */
  /**
   * The default value of the control. A form reset restores the value to it.
   * While the value is unchanged since the start or the last form reset, a
   * new default also sets the value. The `value` attribute also sets it.
   */
  public override set defaultValue(value: string) {
    super.defaultValue = value;
  }

  public override get defaultValue(): string {
    return this._formValue.defaultValue;
  }

  /* alternateName: displayType */
  /**
   * The type of the control.
   * @attr
   */
  @property({ reflect: true })
  public type: InputType = 'text';

  /**
   * Whether the control is read-only.
   *
   * @attr readonly
   * @reflect
   * @default false
   */
  @property({ type: Boolean, attribute: 'readonly' })
  @coercedProperty(reflectReadOnly)
  public readOnly = false;

  /**
   * A hint to the browser for which virtual keyboard layout to display.
   * See [relevant MDN article](https://developer.mozilla.org/en-US/docs/Web/HTML/Global_attributes/inputmode)
   * @attr inputmode
   */
  @property({ attribute: 'inputmode' })
  public override inputMode!: string;

  /**
   * The regular expression the value is validated against.
   * @attr
   */
  @property()
  @coercedProperty(IgcInputComponent._revalidate)
  public pattern?: string = undefined;

  /**
   * The minimum string length required by the control.
   * @attr minlength
   */
  @property({ type: Number, attribute: 'minlength' })
  @coercedProperty(IgcInputComponent._revalidate)
  public minLength?: number = undefined;

  /**
   * The maximum string length of the control.
   * @attr maxlength
   */
  @property({ type: Number, attribute: 'maxlength' })
  @coercedProperty(IgcInputComponent._revalidate)
  public maxLength?: number = undefined;

  /**
   * The minimum value the control accepts.
   * @attr
   */
  @property({ type: Number })
  @coercedProperty(IgcInputComponent._revalidate)
  public min?: number = undefined;

  /**
   * The maximum value the control accepts.
   * @attr
   */
  @property({ type: Number })
  @coercedProperty(IgcInputComponent._revalidate)
  public max?: number = undefined;

  /**
   * The granularity the value must adhere to.
   * @attr
   */
  @property({ type: Number })
  @coercedProperty(IgcInputComponent._revalidate)
  public step?: number = undefined;

  /**
   * Whether the control receives focus automatically.
   * @attr
   */
  @property({ type: Boolean })
  public override autofocus!: boolean;

  /**
   * A hint for the browser on how to autofill the control.
   * @attr
   */
  @property()
  public autocomplete!: string;

  /**
   * Whether the validation rules apply without restricting user input. The user can type past `maxLength`,
   * and the spin buttons of a `number` input can go past `min` and `max`.
   *
   * @attr validate-only
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'validate-only' })
  public validateOnly = false;

  /**
   * The offset of the start of the text selection, in UTF-16 code units.
   * Equals `selectionEnd` when no text is selected. `null` before the first
   * render and for the `email` and `number` types, which have no selection.
   */
  public get selectionStart(): number | null {
    return this._input?.selectionStart ?? null;
  }

  /**
   * The offset of the end of the text selection, in UTF-16 code units.
   * `null` before the first render and for the `email` and `number` types.
   */
  public get selectionEnd(): number | null {
    return this._input?.selectionEnd ?? null;
  }

  constructor() {
    super();
    addSettingMotion(this, () => [this.type]);
  }

  /* blazorSuppress */
  /**
   * Replaces the text from `start` to `end` in the input. Without `start` and
   * `end`, replaces the selected text.
   */
  public setRangeText(
    replacement: string,
    start?: number,
    end?: number,
    selectMode: RangeTextSelectMode = 'preserve'
  ): void {
    this._input?.setRangeText(
      replacement,
      start ?? this._input.selectionStart ?? 0,
      end ?? this._input.selectionEnd ?? 0,
      selectMode
    );
    this._syncValueFromInput();
  }

  /* blazorSuppress */
  /** Sets the text selection range of the control. */
  public setSelectionRange(
    start?: number,
    end?: number,
    direction: SelectionRangeDirection = 'none'
  ): void {
    this._input?.setSelectionRange(start ?? null, end ?? null, direction);
  }

  /** Increments the numeric value of the input by one or more steps. */
  public stepUp(n?: number): void {
    this._input?.stepUp(n);
    this._syncValueFromInput();
  }

  /** Decrements the numeric value of the input by one or more steps. */
  public stepDown(n?: number): void {
    this._input?.stepDown(n);
    this._syncValueFromInput();
  }

  /** No native input before the first render. */
  private _syncValueFromInput(): void {
    if (this._input) {
      this.value = this._input.value;
    }
  }

  // The native input sends the events, so it exists.
  private _handleInput(): void {
    this._commitValue(this._input!.value, 'igcInput');
  }

  private _handleChange(): void {
    this._commitValue(this._input!.value, 'igcChange');
  }

  protected _renderInput() {
    return html`
      <input
        ${ariaBindings(this._ariaTarget.resolveBindings())}
        id=${this._inputId}
        part=${partMap(this._resolvePartNames('input'))}
        name=${ifDefined(this.name)}
        type=${ifDefined(this.type)}
        pattern=${ifDefined(this.pattern)}
        placeholder=${ifDefined(this.placeholder)}
        .value=${live(this.value)}
        ?readonly=${this.readOnly}
        ?disabled=${this.disabled}
        ?required=${this.required}
        ?autofocus=${this.autofocus}
        tabindex=${bindIf(hasNegativeTabIndex(this), -1)}
        autocomplete=${ifDefined(this.autocomplete as any)}
        inputmode=${ifDefined(this.inputMode)}
        min=${bindIf(!this.validateOnly, this.min)}
        max=${bindIf(!this.validateOnly, this.max)}
        minlength=${ifDefined(this.minLength)}
        maxlength=${bindIf(!this.validateOnly, this.maxLength)}
        step=${ifDefined(this.step)}
        @keydown=${this._handleEnterKey}
        @keypress=${this._handleEnterKey}
        @change=${this._handleChange}
        @input=${this._handleInput}
        @blur=${this._handleBlur}
      />
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-input': IgcInputComponent;
  }
}
