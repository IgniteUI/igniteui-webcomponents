import { html, LitElement } from 'lit';
import { property } from 'lit/decorators.js';
import { CalendarDay } from '#internals/date/model.js';
import { registerComponent } from '#internals/definitions/register.js';
import { I18nMixin } from '#internals/mixins/i18n.js';
import { isEmpty } from '#internals/utils/arrays.js';
import { bindIf } from '#internals/utils/lit.js';
import { all } from '#themes/date-range-picker/themes/ranges-themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import type { DateRangeDescriptor, WeekDays } from '../calendar/types.js';
import IgcChipComponent from '../chip/chip.js';
import type {
  CustomDateRange,
  DateRangeValue,
  PredefinedRangeKey,
} from './date-range-picker.js';
import { dateRangeI18nConfig } from './i18n.js';
import { styles } from './predefined-ranges-area.base.css.js';
import {
  fromCustom,
  getPredefinedRanges,
  type RangeChip,
} from './predefined-ranges.js';
import { rangeOverlaps } from './range-shape.js';
import { styles as shared } from './themes/shared/predefined-ranges-area.common.css.js';

/* blazorSuppress */
/**
 * The predefined ranges area component is used within the date range picker and it
 * displays a set of chips with predefined date ranges. The component allows users to quickly select
 * a predefined date range value. Users can also provide custom ranges to be displayed as chips.
 *
 * @element igc-predefined-ranges-area
 *
 * @fires {CustomEvent} igcRangeSelect - Emitted when the user selects a chip. The detail is the range of the chip.
 */
export default class IgcPredefinedRangesAreaComponent extends I18nMixin(
  LitElement,
  dateRangeI18nConfig
) {
  public static readonly tagName = 'igc-predefined-ranges-area';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(IgcPredefinedRangesAreaComponent, IgcChipComponent);
  }

  private get _predefinedRanges(): RangeChip[] {
    return getPredefinedRanges(this, this.predefinedRanges);
  }

  /**
   * Whether the control will show chips with predefined ranges.
   * @attr use-predefined-ranges
   */
  @property({
    type: Boolean,
    reflect: true,
    attribute: 'use-predefined-ranges',
  })
  public usePredefinedRanges = false;

  /**
   * Renders chips with custom ranges based on the elements of the array.
   */
  @property({ attribute: false })
  public customRanges: CustomDateRange[] = [];

  /** The built-in ranges that show, in this order. */
  @property({ attribute: false })
  public predefinedRanges: PredefinedRangeKey[] = [
    'last7Days',
    'currentMonth',
    'last30Days',
    'yearToDate',
  ];

  /** The first day of the week of the `lastWeek` range. */
  @property({ attribute: false })
  public weekStart: WeekDays = 'sunday';

  /** The key of the chip that shows as selected. */
  @property({ attribute: false })
  public selectedRange: string | null = null;

  /** The bounds and the disabled dates of the picker. A chip whose range includes one is disabled. */
  @property({ attribute: false })
  public dateConstraints: DateRangeDescriptor[] = [];

  /** Whether all the chips are disabled, as in a read-only picker. */
  @property({ attribute: false })
  public disabled = false;

  constructor() {
    super();
    addThemingController(this, all);
  }

  /** `selectedRange` owns the selection, so undo the toggle of the chip. */
  private _handleChipSelect(event: CustomEvent<boolean>): void {
    event.stopPropagation();
    (event.target as IgcChipComponent).selected = !event.detail;
  }

  private _handleRangeSelect(range: DateRangeValue, key: string): void {
    const event = new CustomEvent('igcRangeSelect', { detail: range });
    this.dispatchEvent(Object.assign(event, { key }));
  }

  private _renderChip(
    { key, label, getDateRange }: RangeChip,
    today: CalendarDay
  ) {
    const disabled =
      this.disabled ||
      (!isEmpty(this.dateConstraints) &&
        rangeOverlaps(getDateRange(today), this.dateConstraints));

    // A click outside the button of a disabled chip still reaches the host.
    return html`
      <igc-chip
        selectable
        ?disabled=${disabled}
        .selected=${key === this.selectedRange}
        @igcSelect=${this._handleChipSelect}
        @click=${bindIf(!disabled, () => this._handleRangeSelect(getDateRange(), key))}
      >
        ${label}
      </igc-chip>
    `;
  }

  protected override render() {
    const predefined = this.usePredefinedRanges ? this._predefinedRanges : [];
    const chips = [...predefined, ...this.customRanges.map(fromCustom)];
    const today = CalendarDay.today;

    return html`<div part="ranges">
      ${chips.map((chip) => this._renderChip(chip, today))}
    </div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-predefined-ranges-area': IgcPredefinedRangesAreaComponent;
  }
}
