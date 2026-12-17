import { property } from 'lit/decorators.js';
import { hostAria } from '#internals/controllers/aria-projection.js';
import { registerComponent } from '#internals/definitions/register.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { FormAssociatedMixin } from '#internals/mixins/forms/associated.js';
import { FormValueNumberTransformers } from '#internals/mixins/forms/form-transformers.js';
import { createFormValueState } from '#internals/mixins/forms/form-value.js';
import { asNumber } from '#internals/utils/math.js';
import { IgcSliderBaseComponent, sliderDependencies } from './slider-base.js';

export interface IgcSliderComponentEventMap {
  /**
   * Emitted when a value is changed via thumb drag or keyboard interaction.
   */
  igcInput: CustomEvent<number>;
  /**
   * Emitted when a value change is committed on a thumb drag end or keyboard interaction.
   */
  igcChange: CustomEvent<number>;
}

/**
 * A slider component used to select a numeric value within a range.
 *
 * @element igc-slider
 *
 * @slot - Renders slider labels. Their text replaces the numbers in the thumb
 * and tick labels.
 *
 * @fires igcInput - Emitted when a value is changed via thumb drag or keyboard interaction.
 * @fires igcChange - Emitted when a value change is committed on a thumb drag end or keyboard interaction.
 *
 * @csspart base - The base wrapper of the slider.
 * @csspart ticks - The ticks container.
 * @csspart tick-group - The tick group container.
 * @csspart tick - The tick element.
 * @csspart tick-label - The tick label element.
 * @csspart tick-label-inner - The inner element of the tick label.
 * @csspart thumbs - The thumbs container.
 * @csspart thumb - The thumb element.
 * @csspart focused - Added to the thumb part when the thumb has keyboard focus.
 * @csspart thumb-label - The thumb tooltip label container.
 * @csspart thumb-label-inner - The thumb tooltip label inner element.
 * @csspart track - The track container.
 * @csspart steps - The track steps element.
 * @csspart inactive - The inactive element of the track.
 * @csspart fill - The filled part of the track.
 *
 * @cssstate ig-invalid - Set while the control shows its invalid state, that is while `invalid` returns `true`.
 */
export default class IgcSliderComponent extends FormAssociatedMixin(
  EventEmitterMixin<IgcSliderComponentEventMap, typeof IgcSliderBaseComponent>(
    IgcSliderBaseComponent
  )
) {
  public static readonly tagName = 'igc-slider';

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcSliderComponent, ...sliderDependencies);
  }

  protected override readonly _formValue = createFormValueState(this, {
    initialValue: 0,
    transformers: FormValueNumberTransformers,
  });

  /** The value as set, until the update resolves it. */
  private _requestedValue?: number;

  /* @tsTwoWayProperty(true, "igcChange", "detail", false) */
  /**
   * The current value of the component.
   * @attr
   */
  @property({ type: Number })
  public set value(value: number) {
    const requested = asNumber(value, this._formValue.value);
    const resolved = this._validateValue(requested);

    this._requestedValue = this._keepRequest(requested, resolved);
    this._formValue.setValueAndFormState(resolved);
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

  protected override get _activeValue(): number {
    return this.value;
  }

  protected override _normalizeValue(constraintsChanged: boolean): void {
    if (constraintsChanged) {
      const value = this._validateValue(this._requestedValue ?? this.value);

      if (value !== this.value) {
        this._writeFrom('normalize', () => {
          this.value = value;
        });
      }
    }

    this._requestedValue = undefined;
  }

  protected override _getTrackStyle() {
    return { width: `${this._percentOf(this.value)}%` };
  }

  protected override _setActiveValue(value: number): void {
    this._writeFrom('user', () => {
      this.value = value;
    });
  }

  protected override _emitInputEvent() {
    this._emitTouchedEvent('igcInput', { detail: this.value });
  }

  protected override _emitChangeEvent() {
    this._emitTouchedEvent('igcChange', { detail: this.value });
  }

  /**
   * Increments the value of the slider by `stepIncrement * step`, where `stepIncrement` defaults to 1.
   * @param stepIncrement Optional step increment. If no parameter is passed, it defaults to 1.
   */
  public stepUp(stepIncrement: number = 1): void {
    this.value = this.value + stepIncrement * this.step;
  }

  /**
   * Decrements the value of the slider by `stepDecrement * step`, where `stepDecrement` defaults to 1.
   * @param stepDecrement Optional step decrement. If no parameter is passed, it defaults to 1.
   */
  public stepDown(stepDecrement: number = 1): void {
    this.stepUp(-stepDecrement);
  }

  /** Focuses the thumb, as a native range input label does. */
  protected override _handleLabelActivation(): void {
    this.focus();
  }

  protected override _renderThumbs() {
    return this._renderThumb(this.value, hostAria(this));
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-slider': IgcSliderComponent;
  }
}
