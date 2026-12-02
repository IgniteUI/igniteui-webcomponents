import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { property, state } from 'lit/decorators.js';
import { cache } from 'lit/directives/cache.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { addAriaProjector } from '#internals/controllers/aria-projection.js';
import { addSlotController, setSlots } from '#internals/controllers/slot.js';
import { convertToDateRange } from '#internals/date/converters.js';
import { blazorAdditionalDependencies } from '#internals/decorators/blazorAdditionalDependencies.js';
import { shadowOptions } from '#internals/decorators/shadow-options.js';
import { registerComponent } from '#internals/definitions/register.js';
import { getDateTimeFormat } from '#internals/i18n/date-formats.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { createFormValueState } from '#internals/mixins/forms/form-value.js';
import { I18nMixin } from '#internals/mixins/i18n.js';
import { isEmpty } from '#internals/utils/arrays.js';
import { bindIf } from '#internals/utils/lit.js';
import { asNumber, clamp } from '#internals/utils/math.js';
import { equal } from '#internals/utils/objects.js';
import { createIdGenerator } from '#internals/utils/strings.js';
import { all } from '#themes/date-range-picker/themes/themes.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import IgcButtonComponent from '../button/button.js';
import type { DateRangeDescriptor } from '../calendar/types.js';
import type { CommitPolicy } from '../date-picker/commit-session.js';
import {
  IgcDatePickerBaseComponent,
  type IgcPickerBaseEventMap,
  type PickerEditor,
  pickerDependencies,
} from '../date-picker/date-picker.base.js';
import IgcDateTimeInputComponent from '../date-time-input/date-time-input.js';
import {
  formatHasDateParts,
  formatHasTimeParts,
} from '../date-time-input/datetime-mask-parser.js';
import type { DateRangeValue } from '../types.js';
import IgcValidationContainerComponent from '../validation-container/validation-container.js';
import IgcDateRangeInputComponent from './date-range-input.js';
import { DateRangePosition } from './date-range-mask-parser.js';
import { styles } from './date-range-picker.base.css.js';
import { dateRangeI18nConfig } from './i18n.js';
import IgcPredefinedRangesAreaComponent from './predefined-ranges-area.js';
import {
  findRangeChip,
  isPredefinedRangeKey,
  type RangeSelectEvent,
} from './predefined-ranges.js';
import { type RangeEditors, rangeEditors } from './range-editors.js';
import {
  isSameDays,
  normalizeRange,
  rangeShape,
  rangeTransformers,
} from './range-shape.js';
import { styles as shared } from './themes/shared/date-range-picker.common.css.js';
import { dateRangeValidators } from './validators.js';

export type { DateRangeValue } from '../types.js';

/* jsonAPIPlainObject */
/** A predefined date range with label for {@link IgcDateRangePickerComponent.customRanges} */
export interface CustomDateRange {
  /** The text of the chip. */
  label: string;
  /** The range of the chip. `getDateRange` replaces it. */
  dateRange?: DateRangeValue;
  /** The key of the range, which `selectedRange` reports. Without it, the key is the label. */
  key?: string;
  /* blazorSuppress */
  /**
   * Returns the range when the user selects the chip, or when `selectedRange` selects it.
   * With `min`, `max` or `disabledDates`, the picker also calls it when it shows the chips.
   * Use it for a period relative to today, such as the last quarter. It replaces `dateRange`.
   */
  getDateRange?: () => DateRangeValue;
}

/** The keys of the built-in ranges. Weeks start on `weekStart`, and quarters are calendar quarters. */
export type PredefinedRangeKey =
  | 'today'
  | 'yesterday'
  | 'last7Days'
  | 'last30Days'
  | 'lastWeek'
  | 'currentMonth'
  | 'lastMonth'
  | 'currentQuarter'
  | 'lastQuarter'
  | 'quarterToDate'
  | 'currentYear'
  | 'lastYear'
  | 'yearToDate';

export interface IgcSelectedRangeChangeEventArgs {
  /** The key of the range, or `null` when the value does not come from a range. */
  key: string | null;
  /** The label of the range, or `null` when the key is `null`. */
  label: string | null;
  /** The value of the picker. */
  value: DateRangeValue | null;
}

export interface IgcDateRangePickerComponentEventMap extends IgcPickerBaseEventMap<DateRangeValue> {
  igcSelectedRangeChange: CustomEvent<IgcSelectedRangeChangeEventArgs>;
}

export type { DateRangePickerResourceStringsType } from './i18n.js';

const nextId = createIdGenerator('date-range-picker');

/** The chips check their ranges on each open, so a relative range follows the day. */
const noConstraints: DateRangeDescriptor[] = [];
const Slots = setSlots(
  'prefix',
  'prefix-start',
  'prefix-end',
  'suffix',
  'suffix-start',
  'suffix-end',
  'helper-text',
  'bad-input',
  'value-missing',
  'range-overflow',
  'range-underflow',
  'custom-error',
  'invalid',
  'title',
  'header-date',
  'clear-icon',
  'clear-icon-start',
  'clear-icon-end',
  'calendar-icon',
  'calendar-icon-start',
  'calendar-icon-end',
  'calendar-icon-open',
  'calendar-icon-open-start',
  'calendar-icon-open-end',
  'actions',
  'separator'
);

/* blazorIndirectRender */
/* blazorSupportsVisualChildren */
/**
 * A date range field where the user types a start and an end date or selects a range in a calendar.
 * The calendar opens in a dropdown or in a dialog.
 *
 * @element igc-date-range-picker
 *
 * @slot prefix - Renders content before the input (single input).
 * @slot prefix-start - Renders content before the start input (two inputs).
 * @slot prefix-end - Renders content before the end input (two inputs).
 * @slot suffix - Renders content after the input (single input).
 * @slot suffix-start - Renders content after the start input (two inputs).
 * @slot suffix-end - Renders content after the end input (two inputs).
 * @slot helper-text - Renders content below the input.
 * @slot bad-input - Renders content when the range includes a date in the `disabledDates` ranges.
 * @slot value-missing - Renders content when the required validation fails.
 * @slot range-overflow - Renders content when the max validation fails.
 * @slot range-underflow - Renders content when the min validation fails.
 * @slot custom-error - Renders content when a custom message is set with `setCustomValidity()`.
 * @slot invalid - Renders content when the component is in invalid state (validity.valid = false).
 * @slot title - Renders content in the calendar title. It applies only in `dialog` mode.
 * @slot header-date - Renders content instead of the current range in the calendar header. It applies only in `dialog` mode.
 * @slot clear-icon - Renders the icon of the clear button.
 * @slot clear-icon-start - Renders the icon of the clear button for the start input (two inputs).
 * @slot clear-icon-end - Renders the icon of the clear button for the end input (two inputs).
 * @slot calendar-icon - Renders the icon/content for the calendar picker.
 * @slot calendar-icon-start - Renders the icon/content for the calendar picker for the start input (two inputs).
 * @slot calendar-icon-end - Renders the icon/content for the calendar picker for the end input (two inputs).
 * @slot calendar-icon-open - Renders the icon/content for the picker in open state.
 * @slot calendar-icon-open-start - Renders the icon/content for the picker in open state for the start input (two inputs).
 * @slot calendar-icon-open-end - Renders the icon/content for the picker in open state for the end input (two inputs).
 * @slot actions - Renders content in the action part of the picker in open state.
 * @slot separator - Renders the separator element between the two inputs.
 *
 * @fires igcOpening - Emitted before a user interaction opens the calendar. Cancelable.
 * @fires igcOpened - Emitted after a user interaction opens the calendar.
 * @fires igcClosing - Emitted before a user interaction closes the calendar. Cancelable.
 * @fires igcClosed - Emitted after a user interaction closes the calendar.
 * @fires igcChange - Emitted when the user commits a change to the value.
 * @fires igcInput - Emitted when the user types in an input.
 * @fires igcSelectedRangeChange - Emitted before `igcChange` when a commit of the user changes `selectedRange`. In dialog mode, Done commits.
 *
 * @csspart inputs - The wrapper of the start input, the separator and the end input (two inputs).
 * @csspart separator - The separator element between the two inputs.
 * @csspart ranges - The wrapper that renders the custom and predefined ranges.
 * @csspart label - The label wrapper that renders content above the target input.
 * @csspart calendar-icon - The calendar icon wrapper for closed state (single input).
 * @csspart calendar-icon-start - The calendar icon wrapper for closed state for the start input (two inputs).
 * @csspart calendar-icon-end - The calendar icon wrapper for closed state for the end input (two inputs).
 * @csspart calendar-icon-open - The calendar icon wrapper for opened state (single input).
 * @csspart calendar-icon-open-start - The calendar icon wrapper for opened state for the start input (two inputs).
 * @csspart calendar-icon-open-end - The calendar icon wrapper for opened state for the end input (two inputs).
 * @csspart clear-icon - The clear icon wrapper (single input).
 * @csspart clear-icon-start - The clear icon wrapper for the start input (two inputs).
 * @csspart clear-icon-end - The clear icon wrapper for the end input (two inputs).
 * @csspart actions - The wrapper for the custom actions area.
 * @csspart input - The native input element.
 * @csspart prefix - The prefix wrapper.
 * @csspart suffix - The suffix wrapper.
 * @csspart helper-text - The helper-text wrapper that renders content below the target input.
 * @csspart header - The calendar header element.
 * @csspart header-title - The calendar header title element.
 * @csspart header-date - The calendar header date element.
 * @csspart calendar-content - The calendar content element which contains the views and navigation elements.
 * @csspart navigation - The calendar navigation container element.
 * @csspart months-navigation - The calendar months navigation button element.
 * @csspart years-navigation - The calendar years navigation button element.
 * @csspart years-range - The calendar years range element.
 * @csspart navigation-buttons - The calendar navigation buttons container.
 * @csspart navigation-button - The calendar previous/next navigation button.
 * @csspart days-view-container - The calendar days view container element.
 * @csspart days-view - The calendar days view element.
 * @csspart months-view - The calendar months view element.
 * @csspart years-view - The calendar years view element.
 * @csspart days-row - The calendar days row element.
 * @csspart months-row - The calendar months row element.
 * @csspart years-row - The calendar years row element.
 * @csspart calendar-label - The calendar week header label element.
 * @csspart calendar-label-inner - The calendar week header label inner element.
 * @csspart week-number - The calendar week number element.
 * @csspart week-number-inner - The calendar week number inner element.
 * @csspart date - The calendar date element.
 * @csspart date-inner - The calendar date inner element.
 * @csspart first - The calendar first selected date element in range selection.
 * @csspart last - The calendar last selected date element in range selection.
 * @csspart inactive - The calendar inactive date element.
 * @csspart hidden - The calendar hidden date element.
 * @csspart weekend - The calendar weekend date element.
 * @csspart range - The calendar range selected element.
 * @csspart special - The calendar special date element.
 * @csspart disabled - The calendar disabled date element.
 * @csspart single - The calendar single selected date element.
 * @csspart preview - The calendar range selection preview date element.
 * @csspart month - The calendar month element.
 * @csspart month-inner - The calendar month inner element.
 * @csspart year - The calendar year element.
 * @csspart year-inner - The calendar year inner element.
 * @csspart selected - The calendar selected state for element(s). Applies to date, month and year elements.
 * @csspart current - The calendar current state for element(s). Applies to date, month and year elements.
 * @csspart dialog-base - The base of the dialog in dialog mode. Style the backdrop with `::part(dialog-base)::backdrop`.
 * @csspart title - The title of the dialog in dialog mode.
 * @csspart footer - The footer of the dialog in dialog mode, which holds the Cancel and Done buttons.
 *
 * @cssproperty --ig-helper-min-lines - The minimum number of lines below the control for the helper text and the validation messages: `1`, `2` or `3`. A message that shows then uses space that is already there, so the content below does not move. Set it on a container, such as a form, to apply it to all the controls in it. Default is `0`.
 *
 * @cssstate ig-invalid - Set while the control shows its invalid state, that is while `invalid` returns `true`.
 */
@blazorAdditionalDependencies(
  'IgcCalendarComponent, IgcDateTimeInputComponent, IgcDialogComponent, IgcIconComponent, IgcChipComponent, IgcInputComponent'
)
@shadowOptions({ delegatesFocus: true })
export default class IgcDateRangePickerComponent extends I18nMixin(
  EventEmitterMixin<
    IgcDateRangePickerComponentEventMap,
    typeof IgcDatePickerBaseComponent<DateRangeValue>
  >(IgcDatePickerBaseComponent),
  dateRangeI18nConfig
) {
  public static readonly tagName = 'igc-date-range-picker';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcDateRangePickerComponent,
      IgcDateRangeInputComponent,
      IgcDateTimeInputComponent,
      IgcPredefinedRangesAreaComponent,
      IgcButtonComponent,
      ...pickerDependencies
    );
  }

  // #region Internal state & properties

  protected override get __validators() {
    return dateRangeValidators;
  }

  protected override readonly _inputId = nextId();
  protected override readonly _themes = addThemingController(this, all);
  protected override readonly _slots = addSlotController(this, {
    slots: Slots,
  });

  protected override readonly _shape = rangeShape;

  protected override readonly _formValue =
    createFormValueState<DateRangeValue | null>(this, {
      initialValue: null,
      transformers: rangeTransformers,
    });

  protected override _visibleMonths = 2;

  private _placeholder?: string;

  /** The key of the range that set the value. */
  @state()
  private _rangeKey: string | null = null;

  /** The key at the last commit. */
  private _committedRangeKey: string | null = null;

  /** Whether `_rangeKey` waits for `customRanges`. */
  private _rangeKeyPending = false;

  /** The key of a chip, for the write of its range. */
  private _chipKey?: string;

  private get _editors(): RangeEditors {
    return rangeEditors(this.renderRoot, this.useTwoInputs);
  }

  protected override get _ownedEditors(): PickerEditor[] {
    // The render root is created on the first connect.
    return this.renderRoot ? this._editors.editors() : [];
  }

  private get _committedRange(): DateRangeValue | null {
    return this._reportedValue as DateRangeValue | null;
  }

  // #endregion

  // #region Base class hooks

  protected override get _value(): DateRangeValue | null {
    return super._value;
  }

  /** A chip sets its key. The committed dates bring back the committed key; other dates clear it. */
  protected override set _value(value: DateRangeValue | null) {
    const chipKey = this._chipKey;
    this._chipKey = undefined;

    if ((chipKey ?? this._rangeKey ?? this._committedRangeKey) === null) {
      super._value = value;
      return;
    }

    const previous = this.value;
    const committed = this._committedRange;
    super._value = value;

    const key =
      chipKey ??
      (this._formValue.isSameValue(this.value, committed)
        ? this._committedRangeKey
        : this._formValue.isSameValue(this.value, previous)
          ? this._rangeKey
          : null);

    if (key !== this._rangeKey) {
      this._rangeKey = key;
      this._rangeKeyPending = false;
    }
  }

  protected override get _calendarResourceStrings() {
    return this.resourceStrings;
  }

  /** With two inputs, the editor of an end that keeps its date keeps its edit. */
  protected override _editAfterValueChange(
    previous: DateRangeValue | null
  ): { value: DateRangeValue | null } | undefined {
    if (!(this.useTwoInputs && this._editValue)) return undefined;

    const edit = this._editValue.value;
    const value = this._value;
    const end = (key: keyof DateRangeValue): Date | null =>
      equal(previous?.[key] ?? null, value?.[key] ?? null)
        ? (edit?.[key] ?? null)
        : (value?.[key] ?? null);

    return { value: { start: end('start'), end: end('end') } };
  }

  protected override _formatValidationValue(
    value: unknown,
    locale: string
  ): string {
    // A bound of `min` or `max` is a date, the value is a range.
    if (value instanceof Date || value == null) {
      return super._formatValidationValue(value, locale);
    }

    const { start, end } = value as DateRangeValue;

    return [start, end]
      .filter((date) => date !== null)
      .map((date) => super._formatValidationValue(date, locale))
      .join(` ${this.resourceStrings.date_range_picker_date_separator} `);
  }

  protected override _focusAndSelectInput(): void {
    this._editors.focusAfterPick();
  }

  protected override _commitPolicy(): CommitPolicy {
    return this._isDropDown ? 'at-once' : 'on-confirm';
  }

  /** Emits `igcSelectedRangeChange` before `igcChange`, also when only the key changed. */
  protected override _reportChange(detail: unknown, force = false): void {
    const key = this._rangeKey;

    if (key !== this._committedRangeKey) {
      this._committedRangeKey = key;
      this.emitEvent('igcSelectedRangeChange', {
        detail: {
          key,
          label:
            key === null ? null : (findRangeChip(this, key)?.label ?? null),
          value: this.value,
        },
      });
    }

    super._reportChange(detail, force);
  }

  // #endregion

  // #region General properties

  /* @tsTwoWayProperty(true, "igcChange", "detail", false, true) */
  /**
   * The value of the picker: a range with a `start` and an `end` date, or `null` when the range is empty.
   * @attr
   */
  @property({ converter: convertToDateRange })
  public set value(value: DateRangeValue | string | null | undefined) {
    this._value = convertToDateRange(value);
    this._session.endDraft();
    // A set from code commits its key without an event.
    this._committedRangeKey = this._rangeKey;
  }

  public get value(): DateRangeValue | null {
    return this._formValue.value;
  }

  /* blazorCSSuppress */
  /**
   * The default value of the control. A form reset restores the value to it.
   * While the value is unchanged since the start or the last form reset, a
   * new default also sets the value. The `value` attribute also sets it.
   */
  public override set defaultValue(
    value: DateRangeValue | string | null | undefined
  ) {
    super.defaultValue = value;
  }

  public override get defaultValue(): DateRangeValue | null {
    return this._formValue.defaultValue;
  }

  /**
   * The number of months displayed in the calendar: 1 or 2.
   * @attr visible-months
   * @default 2
   */
  @property({ type: Number, attribute: 'visible-months' })
  public override set visibleMonths(value: number) {
    this._visibleMonths = clamp(asNumber(value, 2), 1, 2);
  }

  public override get visibleMonths(): number {
    return this._visibleMonths;
  }

  /**
   * The custom date ranges that the picker shows as chips. A click on a chip selects its range.
   */
  @property({ attribute: false })
  public customRanges: CustomDateRange[] = [];

  /**
   * The built-in ranges that show while `usePredefinedRanges` is set, in this order.
   * The picker skips an unknown key and a repeated key.
   */
  @property({ attribute: false })
  public predefinedRanges: PredefinedRangeKey[] = [
    'last7Days',
    'currentMonth',
    'last30Days',
    'yearToDate',
  ];

  /* @tsTwoWayProperty(true, "igcSelectedRangeChange", "detail.key", false) */
  /**
   * The key of the range that set the value: a built-in key, such as `lastQuarter`, also of a range that does not
   * show, or the key of a custom range. The chip of the range shows as selected.
   * Set it to select the range and set its value. A key that no custom range has yet waits for `customRanges`.
   * It is `null` when the user types or draws other dates, and when the value changes to other dates from code.
   * @attr selected-range
   * @default null
   */
  @property({ attribute: 'selected-range' })
  public set selectedRange(key: string | null) {
    this._selectRangeKey(key ?? null);
  }

  public get selectedRange(): string | null {
    return this._rangeKey;
  }

  /**
   * Whether the picker shows the start and the end date in two separate inputs.
   * @attr use-two-inputs
   */
  @property({ type: Boolean, reflect: true, attribute: 'use-two-inputs' })
  public useTwoInputs = false;

  /**
   * Whether the picker shows chips with predefined ranges.
   * @attr
   */
  @property({
    type: Boolean,
    reflect: true,
    attribute: 'use-predefined-ranges',
  })
  public usePredefinedRanges = false;

  // #endregion

  // #region Input-related properties

  /**
   * The label of the start input.
   * @attr label-start
   */
  @property({ attribute: 'label-start' })
  public labelStart = '';

  /**
   * The label of the end input.
   * @attr label-end
   */
  @property({ attribute: 'label-end' })
  public labelEnd = '';

  /**
   * The placeholder text of the control (single input).
   * @attr
   */
  @property()
  public set placeholder(value: string) {
    this._placeholder = value;
  }

  public get placeholder(): string {
    const rangePlaceholder = `${this.inputFormat} - ${this.inputFormat}`;
    return this._placeholder ?? rangePlaceholder;
  }

  /**
   * The placeholder text of the start input.
   * @attr placeholder-start
   */
  @property({ attribute: 'placeholder-start' })
  public placeholderStart = '';

  /**
   * The placeholder text of the end input.
   * @attr placeholder-end
   */
  @property({ attribute: 'placeholder-end' })
  public placeholderEnd = '';

  // #endregion

  // #region Life-cycle hooks

  constructor() {
    super();

    // The base projector covers the start editor. This one gives the end editor
    // the popup semantics, without the labels.
    addAriaProjector(this, {
      target: () => this._ownedEditors[1] ?? null,
      naming: false,
      state: () => ({
        hasPopup: 'dialog',
        required: this.required ? 'true' : undefined,
      }),
    });
  }

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    // The render swaps the editors, so an edit goes with them.
    if (
      changedProperties.has('useTwoInputs') ||
      changedProperties.has('mode')
    ) {
      this._editValue = undefined;
    }

    super.willUpdate(changedProperties);

    // Before the first render, a key from code follows the settings set after it, such as `weekStart`.
    if (
      (!this.hasUpdated && this._rangeKey !== null) ||
      (this._rangeKeyPending && changedProperties.has('customRanges'))
    ) {
      this._selectRangeKey(this._rangeKey);
    }
  }

  // #endregion

  // #region Public API methods

  /* blazorSuppress */
  /** @internal */
  public hasDateParts(): boolean {
    return formatHasDateParts(this.inputFormat);
  }

  /* blazorSuppress */
  /** @internal */
  public hasTimeParts(): boolean {
    return formatHasTimeParts(this.inputFormat);
  }

  /** Sets the value of the picker to `value`. It does not emit events. */
  public select(value: DateRangeValue | null): void {
    this.value = value;
  }

  // #endregion

  // #region Event handlers

  protected _dialogCancel() {
    this._closeWith(() => this._session.cancel());
  }

  protected _dialogDone() {
    this._closeWith(() => this._session.confirm());
  }

  protected _handleEditorInput(event: Event): void {
    if (!this._acceptEditorEvent(event)) return;

    if (this.nonEditable) {
      event.preventDefault();
      return;
    }

    const editors = this._editors;
    const typed = normalizeRange(editors.typed());
    const typedDate = editors.typedDate(event.target as PickerEditor);

    this._editValue = { value: editors.edit(this._calendarValue) };
    this._setCalendarActiveDate(typedDate ?? typed?.start ?? typed?.end);

    this.emitEvent('igcInput', { detail: typed });
  }

  protected _handleEditorChange(event: Event): void {
    if (this._acceptEditorEvent(event)) {
      this._commitEditorValue(this._editors.committed());
    }
  }

  // #endregion

  // #region Private methods

  /** Selects the range of `key` from code, and commits the key and the value. */
  private _selectRangeKey(key: string | null): void {
    const range = key === null ? undefined : findRangeChip(this, key);
    const value = range?.getDateRange() ?? null;
    this._rangeKeyPending = key !== null && !range;

    // A framework sets the key on each render, so the current or the committed key with its days keeps a draft.
    // Days, not times: a custom range can end at the current time.
    const keeps = (current: DateRangeValue | null) =>
      !value || isSameDays(value, current);

    if (
      (key === this._rangeKey && keeps(this.value)) ||
      (key === this._committedRangeKey && keeps(this._committedRange))
    ) {
      return;
    }

    // Another key ends a draft, as a value from code does. The same days keep the times of the value.
    if (value) {
      this.value = keeps(this.value) ? this.value : value;
    }
    this._rangeKey = this._committedRangeKey = key;
  }

  /** Applies a range chip like a calendar selection, with its key. In dialog mode, Done commits it. */
  private _handleRangeSelect({ detail, key }: RangeSelectEvent): void {
    if (this._isClosing) return;

    // The write of the pick takes the key.
    this._chipKey = key;
    this._writeFrom('user', () => this._session.pick(detail));

    if (this._commitPolicy() === 'at-once' && !this.keepOpenOnSelect) {
      this._hide(true);
    }
  }

  // #endregion

  // #region Rendering

  /**
   * Custom actions stay in the body of the dialog, away from the cancel and
   * done buttons in its footer.
   */
  protected override _renderActions() {
    const hasActions = this._slots.hasAssignedElements('actions');
    const slot = this._isDropDown || hasActions ? undefined : 'footer';

    return html`
      <div part="actions" ?hidden=${!hasActions} slot=${ifDefined(slot)}>
        <slot name="actions"></slot>
      </div>
    `;
  }

  protected _renderPredefinedRanges() {
    const hasRanges =
      (this.usePredefinedRanges &&
        this.predefinedRanges.some(isPredefinedRangeKey)) ||
      !isEmpty(this.customRanges);

    return hasRanges
      ? html`
          <igc-predefined-ranges-area
            .usePredefinedRanges=${this.usePredefinedRanges}
            .predefinedRanges=${this.predefinedRanges}
            .customRanges=${this.customRanges}
            .weekStart=${this.weekStart}
            .selectedRange=${this._rangeKey}
            .dateConstraints=${this.open ? this._dateConstraints : noConstraints}
            .disabled=${this.readOnly}
            .resourceStrings=${this.resourceStrings}
            @igcRangeSelect=${this._handleRangeSelect}
            exportparts="ranges"
          >
          </igc-predefined-ranges-area>
        `
      : nothing;
  }

  protected override _renderPickerContent(id: string) {
    return this._isDropDown
      ? html`${this._renderCalendar(id)} ${this._renderPredefinedRanges()}
        ${this._renderActions()}`
      : html`${this._renderCalendar(id)} ${this._renderActions()}
        ${this._renderPredefinedRanges()}`;
  }

  protected override _renderDialogFooter() {
    const isIndigo = this._themes.theme === 'indigo';

    return html`
      <igc-button
        slot="footer"
        @click=${this._dialogCancel}
        variant=${isIndigo ? 'outlined' : 'flat'}
        >${this.resourceStrings.date_range_picker_cancel_button}</igc-button
      >
      <igc-button
        slot="footer"
        @click=${this._dialogDone}
        variant=${isIndigo ? 'contained' : 'flat'}
        >${this.resourceStrings.date_range_picker_done_button}</igc-button
      >
    `;
  }

  protected _renderInput(
    id: string,
    picker:
      | DateRangePosition.Start
      | DateRangePosition.End = DateRangePosition.Start
  ) {
    const isStart = picker === DateRangePosition.Start;
    const placeholder = isStart ? this.placeholderStart : this.placeholderEnd;
    const label = isStart ? this.labelStart : this.labelEnd;
    const format = getDateTimeFormat(this._displayFormat);
    const value = isStart ? this.value?.start : this.value?.end;

    return html`
      <igc-date-time-input
        id=${id}
        input-format=${ifDefined(this._inputFormat)}
        display-format=${ifDefined(format)}
        ?disabled=${this.disabled}
        ?readonly=${this._isEditorReadOnly}
        .value=${value ?? null}
        .locale=${live(this.locale)}
        .prompt=${this.prompt}
        .outlined=${this.outlined}
        .placeholder=${placeholder}
        .min=${this._min}
        .max=${this._max}
        label=${label}
        @igcChange=${this._handleEditorChange}
        @igcInput=${this._handleEditorInput}
        @keydown=${this._handleEnterKey}
        @keypress=${this._handleEnterKey}
        @click=${bindIf(this._opensOnClick, this._handleInputClick)}
        exportparts="input, label, prefix, suffix"
      >
        ${this._renderEditorSlots(`-${picker}`)}
      </igc-date-time-input>
    `;
  }

  private _renderInputs(idStart: string, idEnd: string) {
    return html`
      <div part="inputs">
        ${this._renderInput(idStart, DateRangePosition.Start)}
        <div part="separator">
          <slot name="separator">
            ${this.resourceStrings.date_range_picker_date_separator}
          </slot>
        </div>
        ${this._renderInput(idEnd, DateRangePosition.End)}
      </div>
    `;
  }

  private _renderSingleInput(id: string) {
    const format = getDateTimeFormat(this.displayFormat)!;

    return html`
      <igc-date-range-input
        id=${id}
        .value=${live(this.value)}
        .placeholder=${this.placeholder}
        label=${this.label}
        ?readonly=${this._isEditorReadOnly}
        ?required=${this.required}
        .outlined=${this.outlined}
        .disabled=${this.disabled}
        .inputFormat=${live(this.inputFormat)}
        .displayFormat=${live(format)}
        .locale=${live(this.locale)}
        .prompt=${this.prompt}
        @igcInput=${this._handleEditorInput}
        @igcChange=${this._handleEditorChange}
        @keydown=${this._handleEnterKey}
        @keypress=${this._handleEnterKey}
        @click=${bindIf(this._opensOnClick, this._handleInputClick)}
        exportparts="input, label, prefix, suffix"
      >
        ${this._renderEditorSlots()}
      </igc-date-range-input>
    `;
  }

  protected override render(): TemplateResult {
    const id = this.id || this._inputId;
    const anchor = this.useTwoInputs ? `${id}-start` : id;

    return html`
      ${cache(
        this.useTwoInputs
          ? this._renderInputs(anchor, `${id}-end`)
          : this._renderSingleInput(id)
      )}
      ${this._renderPicker(anchor)}
      ${IgcValidationContainerComponent.create(this)}
    `;
  }

  // #endregion
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-date-range-picker': IgcDateRangePickerComponent;
  }
}
