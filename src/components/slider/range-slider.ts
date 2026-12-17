import { html } from 'lit';
import { property, query } from 'lit/decorators.js';

import {
  type ARIABindings,
  hostAria,
  resolveNaming,
} from '#internals/controllers/aria-projection.js';
import { registerComponent } from '#internals/definitions/register.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { HostAriaMixin } from '#internals/mixins/host-aria.js';
import { getCenterPoint } from '#internals/utils/dom.js';
import { asNumber } from '#internals/utils/math.js';
import { isDefined } from '#internals/utils/types.js';
import { IgcSliderBaseComponent, sliderDependencies } from './slider-base.js';

/* blazorSuppress */
export interface IgcRangeSliderValueEventArgs {
  lower: number;
  upper: number;
}

export interface IgcRangeSliderComponentEventMap {
  /**
   * Emitted when a value is changed via thumb drag or keyboard interaction.
   */
  igcInput: CustomEvent<IgcRangeSliderValueEventArgs>;
  /**
   * Emitted when a value change is committed on a thumb drag end or keyboard interaction.
   */
  igcChange: CustomEvent<IgcRangeSliderValueEventArgs>;
}

/** The value of a thumb, as resolved and as set. */
interface ThumbValue {
  /** `undefined` while unset, so the thumb follows its bound. */
  value?: number;
  /** The value as set, until the update resolves it. */
  requested?: number;
}

/**
 * A range slider component used to select two numeric values within a range.
 *
 * @element igc-range-slider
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
 */
export default class IgcRangeSliderComponent extends EventEmitterMixin<
  IgcRangeSliderComponentEventMap,
  typeof IgcSliderBaseComponent
>(HostAriaMixin(IgcSliderBaseComponent)) {
  public static readonly tagName = 'igc-range-slider';

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcRangeSliderComponent, ...sliderDependencies);
  }

  @query('#thumbFrom')
  private _thumbFrom!: HTMLElement;

  @query('#thumbTo')
  private _thumbTo!: HTMLElement;

  private readonly _lower: ThumbValue = {};
  private readonly _upper: ThumbValue = {};

  /**
   * The current value of the lower thumb. Until it is set, it follows
   * `lowerBound`, or the nearest step inside the bounds when `lowerBound` is
   * off the steps. The removal of the attribute, or a `null` value, unsets it
   * again.
   * @attr
   */
  @property({ type: Number })
  public set lower(val: number | null | undefined) {
    this._setThumbValue(this._lower, val);
  }

  public get lower(): number {
    return this._lower.value ?? this._validateValue(this.lowerBound);
  }

  /**
   * The current value of the upper thumb. Until it is set, it follows
   * `upperBound`, or the nearest step inside the bounds when `upperBound` is
   * off the steps. The removal of the attribute, or a `null` value, unsets it
   * again.
   * @attr
   */
  @property({ type: Number })
  public set upper(val: number | null | undefined) {
    this._setThumbValue(this._upper, val);
  }

  public get upper(): number {
    return this._upper.value ?? this._validateValue(this.upperBound);
  }

  /**
   * The accessible name of the lower thumb.
   * @attr thumb-label-lower
   */
  @property({ attribute: 'thumb-label-lower' })
  public thumbLabelLower!: string;

  /**
   * The accessible name of the upper thumb.
   * @attr thumb-label-upper
   */
  @property({ attribute: 'thumb-label-upper' })
  public thumbLabelUpper!: string;

  protected override get _activeValue(): number {
    return this._activeThumb === this._thumbFrom ? this.lower : this.upper;
  }

  protected override _normalizeValue(constraintsChanged: boolean): void {
    for (const thumb of [this._lower, this._upper]) {
      const value = thumb.requested ?? thumb.value;

      if (constraintsChanged && isDefined(value)) {
        thumb.value = this._validateValue(value);
      }

      thumb.requested = undefined;
    }

    // A crossed pair from code swaps, as on a drag. Only set values can cross.
    if (this.lower > this.upper) {
      [this._lower.value, this._upper.value] = [this.upper, this.lower];
    }
  }

  protected override _getTrackStyle() {
    const start = this._percentOf(this.lower);
    return {
      insetInlineStart: `${start}%`,
      width: `${this._percentOf(this.upper) - start}%`,
    };
  }

  protected override _closestHandle(event: PointerEvent): HTMLElement {
    const fromX = getCenterPoint(this._thumbFrom).x;
    const toX = getCenterPoint(this._thumbTo).x;
    const pointerX = event.clientX;
    const closerToEnd =
      fromX === toX
        ? toX < pointerX
        : Math.abs(pointerX - toX) < Math.abs(pointerX - fromX);

    return closerToEnd ? this._thumbTo : this._thumbFrom;
  }

  protected override _setActiveValue(value: number): void {
    // Set only the moved thumb, so an unset one keeps following its bound.
    if (this._activeThumb === this._thumbFrom) {
      this.lower = value;
    } else {
      this.upper = value;
    }

    const { lower, upper } = this;

    // A thumb that passes the other one swaps with it. Only set values can
    // cross, so a thumb that only meets an unset one leaves it unset. The
    // focus moves to the other thumb in both cases.
    if (lower > upper) {
      [this.lower, this.upper] = [upper, lower];
    }

    if (lower >= upper) {
      this._toggleActiveThumb();
    }
  }

  protected override _emitInputEvent() {
    this.emitEvent('igcInput', {
      detail: { lower: this.lower, upper: this.upper },
    });
  }

  protected override _emitChangeEvent() {
    this.emitEvent('igcChange', {
      detail: { lower: this.lower, upper: this.upper },
    });
  }

  /** `null` unsets the thumb, and a value that is not a number changes nothing. */
  private _setThumbValue(
    thumb: ThumbValue,
    val: number | null | undefined
  ): void {
    if (val == null) {
      thumb.value = undefined;
      thumb.requested = undefined;
      return;
    }

    const requested = asNumber(val, Number.NaN);

    if (!Number.isNaN(requested)) {
      thumb.value = this._validateValue(requested);
      thumb.requested = this._keepRequest(requested, thumb.value);
    }
  }

  private _toggleActiveThumb() {
    const thumb =
      this._activeThumb === this._thumbFrom ? this._thumbTo : this._thumbFrom;
    thumb.focus();
  }

  /**
   * The host name labels the group of the thumbs. An unnamed group gets no
   * role.
   */
  protected override _thumbsAria(): ARIABindings {
    const naming = resolveNaming(this, false);

    return naming.labelledBy || naming.label
      ? { role: 'group', ...naming }
      : {};
  }

  protected override _renderThumbs() {
    const { describedBy } = hostAria(this);

    return html`
      ${this._renderThumb(
        this.lower,
        { label: this.thumbLabelLower, describedBy },
        'thumbFrom'
      )}
      ${this._renderThumb(
        this.upper,
        { label: this.thumbLabelUpper, describedBy },
        'thumbTo'
      )}
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-range-slider': IgcRangeSliderComponent;
  }
}
