import { getDateFormatter } from 'igniteui-i18n-core';
import { html, nothing, type TemplateResult } from 'lit';
import { property, query, queryAll, state } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import {
  addKeybindings,
  arrowDown,
  arrowLeft,
  arrowRight,
  arrowUp,
  endKey,
  homeKey,
  pageDownKey,
  pageUpKey,
  shiftKey,
} from '#internals/controllers/key-bindings.js';
import { CalendarDay, YEAR_RANGE } from '#internals/date/model.js';
import { registerComponent } from '#internals/definitions/register.js';
import { EventEmitterMixin } from '#internals/mixins/event-emitter.js';
import { partMap } from '#internals/part-map.js';
import { firstOf, lastOf } from '#internals/utils/arrays.js';
import { getElementFromPath } from '#internals/utils/events.js';
import { clamp, clampToward } from '#internals/utils/math.js';
import { formatString } from '#internals/utils/strings.js';
import { all } from '#themes/calendar/themes/calendar.js';
import { addThemingController } from '#theming/theming-controller.js';
import { styles as componentBase } from '../../styles/common/component.css.js';
import IgcIconComponent from '../icon/icon.js';
import type { ContentOrientation } from '../types.js';
import { IgcCalendarBaseComponent } from './base.js';
import IgcDaysViewComponent from './days-view/days-view.js';
import {
  getYearRange,
  isDateInRanges,
  isDatePartBefore,
  MONTHS_PER_ROW,
  monthIndex,
  monthOffset,
  YEAR_RANGE_DAYS,
  YEARS_PER_PAGE,
  YEARS_PER_ROW,
} from './helpers.js';
import IgcMonthsViewComponent from './months-view/months-view.js';
import { styles } from './themes/calendar.base.css.js';
import type {
  CalendarActiveView,
  CalendarHeaderOrientation,
  IgcCalendarComponentEventMap,
} from './types.js';
import IgcYearsViewComponent from './years-view/years-view.js';

export const focusActiveDate = Symbol();

export type ShowDateOptions = {
  /** Puts the date in the first month, also when the calendar shows it. */
  first?: boolean;
};

/** The maximum number of consecutive disabled days that keyboard navigation skips. */
const MAX_DISABLED_DATE_SKIP = 1000;

/* blazorIndirectRender */
/* blazorSupportsVisualChildren */
/**
 * A calendar that lets the user select a single date, multiple dates or a date range.
 *
 * @element igc-calendar
 *
 * @slot title - Renders the title of the calendar header.
 * @slot header-date - Renders content instead of the current date/range in the calendar header.
 *
 * @fires igcChange - Emitted when the user changes the value of the calendar.
 *
 * @csspart header - The header element of the calendar.
 * @csspart header-title - The header title element of the calendar.
 * @csspart header-date - The header date element of the calendar.
 * @csspart content - The content element which contains the views and navigation elements of the calendar.
 * @csspart content-vertical - The content element which contains the views and navigation elements of the calendar in vertical orientation.
 * @csspart navigation - The navigation container element of the calendar.
 * @csspart picker-dates - The container of the month and year navigation buttons, or of the years range.
 * @csspart months-navigation - The months navigation button element of the calendar.
 * @csspart years-navigation - The years navigation button element of the calendar.
 * @csspart years-range - The years range element of the calendar.
 * @csspart navigation-buttons - The navigation buttons container of the calendar.
 * @csspart navigation-button - Previous/next navigation button of the calendar.
 * @csspart vertical - Added to the navigation-button part when the orientation is `vertical`.
 * @csspart days-view-container - The days view container element of the calendar.
 * @csspart days-view - Days view element of the calendar.
 * @csspart months-view - The months view element of the calendar.
 * @csspart years-view - The years view element of the calendar.
 * @csspart days-row - Days row element of the calendar.
 * @csspart months-row - Months row element of the calendar.
 * @csspart years-row - Years row element of the calendar.
 * @csspart label - Week header label element of the calendar.
 * @csspart label-inner - Week header label inner element of the calendar.
 * @csspart week-number - Week number element of the calendar.
 * @csspart week-number-inner - Week number inner element of the calendar.
 * @csspart date - Date element of the calendar.
 * @csspart date-inner - Date inner element of the calendar.
 * @csspart first - The first selected date element of the calendar in range selection.
 * Also applies to the week numbers header cell.
 * @csspart last - The last selected date element of the calendar in range selection.
 * Also applies to the week number of the last rendered week.
 * @csspart inactive - Inactive date element of the calendar.
 * @csspart hidden - Hidden date element of the calendar.
 * @csspart weekend - Weekend date element of the calendar.
 * @csspart range - Range selected element of the calendar.
 * @csspart special - Special date element of the calendar.
 * @csspart disabled - Disabled date element of the calendar.
 * @csspart single - Single selected date element of the calendar.
 * @csspart preview - Range selection preview date element of the calendar.
 * @csspart month - Month element of the calendar.
 * @csspart month-inner - Month inner element of the calendar.
 * @csspart year - Year element of the calendar.
 * @csspart year-inner - Year inner element of the calendar.
 * @csspart selected - Indicates selected state. Applies to date, month and year elements of the calendar.
 * @csspart current - Indicates current state. Applies to date, month and year elements of the calendar.
 */
export default class IgcCalendarComponent extends EventEmitterMixin<
  IgcCalendarComponentEventMap,
  typeof IgcCalendarBaseComponent
>(IgcCalendarBaseComponent) {
  public static readonly tagName = 'igc-calendar';
  public static override styles = [componentBase, styles];

  /* blazorSuppress */
  public static register(): void {
    registerComponent(
      IgcCalendarComponent,
      IgcIconComponent,
      IgcDaysViewComponent,
      IgcMonthsViewComponent,
      IgcYearsViewComponent
    );
  }

  //#region Internal state

  private readonly _contentRef = createRef<HTMLDivElement>();

  private get _isDayView(): boolean {
    return this.activeView === 'days';
  }

  private get _isMonthView(): boolean {
    return this.activeView === 'months';
  }

  private get _isYearView(): boolean {
    return this.activeView === 'years';
  }

  /** The accessible name of a navigation button, based on what it pages through. */
  private _getNavigationLabel(delta: -1 | 1): string {
    const isPrevious = delta < 0;
    const strings = this.resourceStrings;

    switch (this.activeView) {
      case 'days':
        return isPrevious
          ? strings.calendar_previous_month
          : strings.calendar_next_month;
      case 'months':
        return isPrevious
          ? strings.calendar_previous_year
          : strings.calendar_next_year;
      case 'years':
        return formatString(
          isPrevious
            ? strings.calendar_previous_years
            : strings.calendar_next_years,
          YEARS_PER_PAGE
        );
    }
  }

  /** The active date moved one navigation page in the direction of `delta`. */
  private _pageDate(delta: -1 | 1): CalendarDay {
    return this._activeDate.add(
      this._isDayView ? 'month' : 'year',
      (this._isYearView ? YEARS_PER_PAGE : 1) * delta
    );
  }

  @state()
  private _activeDaysViewIndex = 0;

  @queryAll(IgcDaysViewComponent.tagName)
  private readonly _daysViews!: NodeListOf<IgcDaysViewComponent>;

  @query(IgcMonthsViewComponent.tagName)
  private readonly _monthsView!: IgcMonthsViewComponent;

  @query(IgcYearsViewComponent.tagName)
  private readonly _yearsView!: IgcYearsViewComponent;

  //#endregion

  //#region Public attributes and properties

  /**
   * Whether the calendar hides the dates that do not belong to the current month.
   * @attr hide-outside-days
   * @default false
   */
  @property({ type: Boolean, attribute: 'hide-outside-days', reflect: true })
  public hideOutsideDays = false;

  /**
   * Whether the calendar hides its header.
   * In `multiple` selection mode, the header is always hidden.
   *
   * @attr hide-header
   * @default false
   */
  @property({ type: Boolean, attribute: 'hide-header', reflect: true })
  public hideHeader = false;

  /**
   * The orientation of the calendar header.
   * @attr header-orientation
   * @default "horizontal"
   */
  @property({ reflect: true, attribute: 'header-orientation' })
  public headerOrientation: CalendarHeaderOrientation = 'horizontal';

  /**
   * The orientation of the calendar months when more than one month
   * is being shown.
   * @attr orientation
   * @default "horizontal"
   */
  @property()
  public orientation: ContentOrientation = 'horizontal';

  /**
   * The number of months displayed in the days view.
   * @attr visible-months
   * @default 1
   */
  @property({ type: Number, attribute: 'visible-months' })
  public visibleMonths = 1;

  /**
   * The active view of the calendar: `days`, `months` or `years`.
   * @attr active-view
   * @default "days"
   */
  @property({ attribute: 'active-view' })
  public activeView: CalendarActiveView = 'days';

  /** The options used to format the months and the weekdays in the calendar views. */
  @property({ attribute: false })
  public formatOptions: Pick<Intl.DateTimeFormatOptions, 'month' | 'weekday'> =
    { month: 'long', weekday: 'narrow' };

  //#endregion

  //#region Lifecycle hooks

  constructor() {
    super();

    addThemingController(this, all);

    addKeybindings(this, {
      skip: this._shouldSkipKeyboardEvent,
      ref: this._contentRef,
      bindingDefaults: { repeat: true },
    })
      .set(arrowLeft, this._handleArrowKey.bind(this, 'day', -1))
      .set(arrowRight, this._handleArrowKey.bind(this, 'day', 1))
      .set(arrowUp, this._handleArrowKey.bind(this, 'week', -1))
      .set(arrowDown, this._handleArrowKey.bind(this, 'week', 1))
      .set([shiftKey, pageUpKey], this._handleShiftPageKeys.bind(this, -1))
      .set([shiftKey, pageDownKey], this._handleShiftPageKeys.bind(this, 1))
      .set(pageUpKey, this._handlePageKeys.bind(this, -1))
      .set(pageDownKey, this._handlePageKeys.bind(this, 1))
      .set(homeKey, this._activateEdgeOfView.bind(this, 'start'))
      .set(endKey, this._activateEdgeOfView.bind(this, 'end'));
  }

  //#endregion

  //#region Keyboard event handlers

  private _shouldSkipKeyboardEvent(_: Element, event: KeyboardEvent): boolean {
    return !getElementFromPath(
      `${IgcDaysViewComponent.tagName}, ${IgcMonthsViewComponent.tagName}, ${IgcYearsViewComponent.tagName}`,
      event
    );
  }

  private _handleArrowKey(period: 'day' | 'week', delta: -1 | 1): void {
    if (this._isDayView) {
      const date = this._getNextEnabledDate(
        this._activeDate.add(period, delta),
        delta
      );
      this._updateViewIndex(date, delta);
      this._activeDate = date;
    } else {
      const monthOrYear = this._isMonthView ? 'month' : 'year';
      const monthOrYearDelta =
        (this._isMonthView ? MONTHS_PER_ROW : YEARS_PER_ROW) * delta;

      this._activeDate = this._getNextEnabledDate(
        this._activeDate.add(
          monthOrYear,
          period === 'week' ? monthOrYearDelta : delta
        ),
        delta
      );
    }

    this[focusActiveDate]();
  }

  private _handlePageKeys(delta: -1 | 1): void {
    this._moveActiveDate(this._pageDate(delta), delta);
  }

  private _handleShiftPageKeys(delta: -1 | 1): void {
    if (this._isDayView) {
      this._moveActiveDate(this._activeDate.add('year', delta), delta);
    }
  }

  /**
   * Moves the active date to the first or last date of the view.
   * It skips the disabled dates toward the middle.
   */
  private _activateEdgeOfView(edge: 'start' | 'end'): void {
    const isStart = edge === 'start';
    const delta = isStart ? 1 : -1;
    let target: CalendarDay;

    switch (this.activeView) {
      case 'days': {
        const months = this._getActiveDates();
        const index = isStart ? 0 : months.length - 1;
        const month = months[index];

        target = isStart
          ? month.set({ date: 1 })
          : month.set({ month: month.month + 1, date: 0 });
        this._activeDaysViewIndex = index;
        break;
      }
      case 'months':
        target = this._activeDate.set({ month: isStart ? 0 : 11 });
        break;
      case 'years': {
        const { start, end } = getYearRange(this._activeDate, YEARS_PER_PAGE);
        target = this._activeDate.set({ year: isStart ? start : end });
        break;
      }
    }

    this._moveActiveDate(target, delta);
  }

  //#endregion

  //#region Event handlers

  /** Activates the month or year picked in the current view and opens `view`. */
  private _handlePeriodChange(
    view: CalendarActiveView,
    event: CustomEvent<Date>
  ): void {
    event.stopPropagation();
    this.activeDate = event.detail;
    this._openView(view);
  }

  private _handleValueChange(event: CustomEvent<Date>): void {
    event.stopPropagation();

    if (this._selectDate(CalendarDay.from(event.detail))) {
      this.emitEvent('igcChange', {
        detail: this._isSingle ? (this.value as Date) : this.values,
      });
    }
  }

  private _handleActiveDateChange(event: CustomEvent<Date>): void {
    event.stopPropagation();

    // Only the days views of the template bind this listener.
    const view = event.target as IgcDaysViewComponent;
    const index = Array.from(this._daysViews).indexOf(view);

    // Read before the state changes, because the view dates derive from it.
    const renderedMonth = this._getActiveDates()[index];

    this._activeDaysViewIndex = index;
    this.activeDate = event.detail;

    // The tab stop cell is about to be replaced, so the focus must move with it.
    if (monthOffset(this._activeDate, renderedMonth) !== 0) {
      this[focusActiveDate]();
    }
  }

  private _handleRangePreviewChange(event: CustomEvent<Date>): void {
    event.stopPropagation();
    this._rangePreviewDate = event.detail
      ? CalendarDay.from(event.detail)
      : undefined;
  }

  //#endregion

  //#region Internal navigation methods

  /** Makes the month rendered by the view at `viewIndex` the active one. */
  private _setActiveDaysView(viewIndex: number): void {
    this.activeDate = this._getActiveDates()[viewIndex].native;
    this._activeDaysViewIndex = viewIndex;
  }

  private _navigate(delta: -1 | 1): void {
    this._activeDate = this._keepInYearRange(this._pageDate(delta));
  }

  /** Whether a page in the direction of `delta` shows more of the year range. */
  private _canPage(delta: -1 | 1): boolean {
    const { min, max } = YEAR_RANGE;

    if (this._isDayView) {
      const months = this._getActiveDates();
      const { first, last } = YEAR_RANGE_DAYS;

      return delta < 0
        ? monthIndex(firstOf(months)!) > monthIndex(first)
        : monthIndex(lastOf(months)!) < monthIndex(last);
    }

    const { start, end } = getYearRange(
      this._activeDate,
      this._isYearView ? YEARS_PER_PAGE : 1
    );
    return delta < 0 ? start > min : end < max;
  }

  /** Opens `view`. From the days view, the month at `viewIndex` becomes the active one. */
  private _openView(view: CalendarActiveView, viewIndex?: number): void {
    if (viewIndex !== undefined && this._isDayView) {
      this._setActiveDaysView(viewIndex);
    }

    this.activeView = view;
    this[focusActiveDate]();
  }

  //#endregion

  //#region Internal API

  /** @hidden @internal */
  public async [focusActiveDate](options?: FocusOptions): Promise<void> {
    await this.updateComplete;

    switch (this.activeView) {
      case 'days':
        return this._daysViews
          .item(this._activeDaysViewIndex)
          .focusActiveDate(options);
      case 'months':
        return this._monthsView.focusActiveDate(options);
      case 'years':
        return this._yearsView.focusActiveDate(options);
    }
  }

  /** Moves to the adjacent view when `date` leaves the month of the active view. */
  private _updateViewIndex(date: CalendarDay, delta: -1 | 1): void {
    if (this.visibleMonths > 1 && date.month !== this._activeDate.month) {
      this._activeDaysViewIndex = clamp(
        this._activeDaysViewIndex + delta,
        0,
        this.visibleMonths - 1
      );
    }
  }

  private _getActiveDates(): CalendarDay[] {
    const current = this._activeDaysViewIndex;
    const length = Math.max(this.visibleMonths, 1);

    return Array.from({ length }, (_, i) =>
      this._activeDate.add('month', i - current)
    );
  }

  /**
   * Returns the first enabled date from `start`, one day at a time in the direction of `delta`.
   * The search is bounded, because the disabled dates can be an open-ended range.
   */
  private _getNextEnabledDate(start: CalendarDay, delta: -1 | 1): CalendarDay {
    const disabled = this._disabledDates;
    let current = this._keepInYearRange(start);

    for (let i = 0; i <= MAX_DISABLED_DATE_SKIP; i++) {
      if (!isDateInRanges(current, disabled)) {
        return current;
      }

      const next = this._keepInYearRange(current.add('day', delta));

      // A disabled edge date of the year range: no date is left to try.
      if (next.equalTo(current)) {
        break;
      }

      current = next;
    }

    return this._activeDate;
  }

  /**
   * Keeps `target` in the year range. An active date outside it, such as one set
   * from code, only moves toward it.
   */
  private _keepInYearRange(target: CalendarDay): CalendarDay {
    const { first, last } = YEAR_RANGE_DAYS;
    const time = clampToward(
      target.timestamp,
      this._activeDate.timestamp,
      first.timestamp,
      last.timestamp
    );

    return time === target.timestamp
      ? target
      : CalendarDay.from(new Date(time));
  }

  /** Makes the first enabled date from `start` the active one and focuses it. */
  private _moveActiveDate(start: CalendarDay, delta: -1 | 1): void {
    this._activeDate = this._getNextEnabledDate(start, delta);
    this[focusActiveDate]();
  }

  //#endregion

  protected _renderNavigationButtons() {
    const part = partMap({
      'navigation-button': true,
      vertical: this.orientation === 'vertical',
    });
    const button = (delta: -1 | 1, icon: string) => html`
      <button
        part=${part}
        aria-label=${this._getNavigationLabel(delta)}
        ?disabled=${!this._canPage(delta)}
        @click=${() => this._navigate(delta)}
      >
        <igc-icon
          aria-hidden="true"
          name=${icon}
          collection="default"
        ></igc-icon>
      </button>
    `;

    return html`
      <div part="navigation-buttons">
        ${button(-1, 'arrow_prev')}${button(1, 'arrow_next')}
      </div>
    `;
  }

  protected _renderMonthButtonNavigation(
    active: CalendarDay,
    viewIndex: number
  ): TemplateResult {
    const formatter = getDateFormatter();
    const label = formatter.formatDateTime(active.native, this.locale, {
      month: 'long',
    });
    const value = formatter.formatDateTime(active.native, this.locale, {
      month: this.formatOptions.month,
    });
    const ariaLabel = `${label}, ${this.resourceStrings.calendar_select_month}`;

    return html`
      <button
        part="months-navigation"
        aria-label=${ariaLabel}
        @click=${() => this._openView('months', viewIndex)}
      >
        ${value}
      </button>
    `;
  }

  /** The year with the unit of the locale - `2025年` for `ja`, `2025 г.` for `bg`. */
  protected _formatYear(day: CalendarDay): string {
    return getDateFormatter().formatDateTime(day.native, this.locale, {
      year: 'numeric',
    });
  }

  protected _renderYearButtonNavigation(
    active: CalendarDay,
    viewIndex: number
  ): TemplateResult {
    const year = this._formatYear(active);
    const ariaLabel = `${year}, ${this.resourceStrings.calendar_select_year}`;

    return html`
      <button
        part="years-navigation"
        aria-label=${ariaLabel}
        @click=${() => this._openView('years', viewIndex)}
      >
        ${year}
      </button>
    `;
  }

  /**
   * The off-screen live region for the period after navigation. One region serves the whole
   * calendar, because one per month announces the same change many times. The years view has its own.
   */
  protected _renderActivePeriod() {
    if (this._isYearView) {
      return nothing;
    }

    const { format } = getDateFormatter().getIntlFormatter(this.locale, {
      month: 'long',
      year: 'numeric',
    });

    return html`
      <span class="aria-off-screen" aria-live="polite">
        ${this._isDayView ? format(this._activeDate.native) : this._formatYear(this._activeDate)}
      </span>
    `;
  }

  protected _renderYearRangeNavigation(active: CalendarDay): TemplateResult {
    const { start, end } = getYearRange(active, YEARS_PER_PAGE);

    return html`
      <span part="years-range" aria-live="polite"> ${start} - ${end} </span>
    `;
  }

  /** Renders the month and year buttons of the days view in the field order of the locale. */
  protected _renderDayViewNavigation(
    active: CalendarDay,
    viewIndex: number
  ): TemplateResult[] {
    const parts = getDateFormatter().formatDateTimeToParts(
      active.native,
      this.locale,
      { year: 'numeric', month: this.formatOptions.month }
    );
    const yearFirst = isDatePartBefore(parts, 'year', 'month');

    const month = this._renderMonthButtonNavigation(active, viewIndex);
    const year = this._renderYearButtonNavigation(active, viewIndex);

    return yearFirst ? [year, month] : [month, year];
  }

  protected _renderNavigation(
    date?: CalendarDay,
    showButtons = true,
    viewIndex = 0
  ): TemplateResult {
    const activeDate = date ?? this._activeDate;

    return html`
      <div part="navigation">
        <div part="picker-dates">
          ${this._renderViewNavigation(activeDate, viewIndex)}
        </div>
        ${showButtons ? this._renderNavigationButtons() : nothing}
      </div>
    `;
  }

  private _renderViewNavigation(date: CalendarDay, viewIndex: number) {
    /* c8 ignore next 3 -- subclass only: an unknown view */
    if (!(this._isDayView || this._isMonthView || this._isYearView)) {
      return nothing;
    }

    if (this._isDayView) {
      return this._renderDayViewNavigation(date, viewIndex);
    }

    return this._isMonthView
      ? this._renderYearButtonNavigation(date, viewIndex)
      : this._renderYearRangeNavigation(date);
  }

  protected _renderHeader() {
    if (this.hideHeader || this._isMultiple) {
      return nothing;
    }

    const title = this._isSingle
      ? this.resourceStrings.calendar_select_date
      : this.resourceStrings.calendar_range_placeholder;

    // A label and its value, not headings: a component cannot know the heading
    // level of its page. The themes set the typography.
    return html`
      <div part="header">
        <div part="header-title">
          <slot name="title">${title}</slot>
        </div>
        <div part="header-date">${this._renderHeaderDate()}</div>
      </div>
    `;
  }

  protected _renderHeaderDateSingle(): TemplateResult {
    const date = this.value ?? CalendarDay.today.native;
    const { locale } = this;
    const formatter = getDateFormatter();
    const weekdayOptions: Intl.DateTimeFormatOptions = { weekday: 'short' };
    const dateOptions: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric',
    };

    if (this.headerOrientation !== 'vertical') {
      const formatted = formatter.formatDateTime(date, locale, {
        ...weekdayOptions,
        ...dateOptions,
      });
      return html`<slot name="header-date">${formatted}</slot>`;
    }

    // The weekday and the month/day on separate lines, in the field order of the locale
    const parts = formatter.formatDateTimeToParts(date, locale, {
      ...weekdayOptions,
      ...dateOptions,
    });
    const weekday = formatter.formatDateTime(date, locale, weekdayOptions);
    const monthDay = formatter.formatDateTime(date, locale, dateOptions);
    const [first, second] = isDatePartBefore(parts, 'weekday', 'month')
      ? [weekday, monthDay]
      : [monthDay, weekday];

    return html`<slot name="header-date">${first}<br />${second}</slot>`;
  }

  protected _renderHeaderDateRange(): TemplateResult {
    const values = this.values;
    const { format } = getDateFormatter().getIntlFormatter(this.locale, {
      month: 'short',
      day: 'numeric',
    });
    const { calendar_range_label_start, calendar_range_label_end } =
      this.resourceStrings;

    const start = this._hasValues
      ? format(firstOf(values))
      : calendar_range_label_start;
    const end =
      this._hasValues && values.length > 1
        ? format(lastOf(values))
        : calendar_range_label_end;

    return html`
      <slot name="header-date">
        <span>${start}</span>
        <span> - </span>
        <span>${end}</span>
      </slot>
    `;
  }

  protected _renderHeaderDate(): TemplateResult {
    return this._isSingle
      ? this._renderHeaderDateSingle()
      : this._renderHeaderDateRange();
  }

  protected _renderDaysView(): TemplateResult {
    const activeDates = this._getActiveDates();
    const horizontal = this.orientation === 'horizontal';
    const length = activeDates.length - 1;
    const format = this.formatOptions.weekday;
    const weekStart = this.weekStart;
    const { value, values } = this;

    return html`${activeDates.map(
      (date, idx) => html`
        <div part="days-view-container">
          ${this._renderNavigation(
            date,
            horizontal ? idx === length : idx === 0,
            idx
          )}
          <igc-days-view
            @igcChange=${this._handleValueChange}
            @igcActiveDateChange=${this._handleActiveDateChange}
            @igcRangePreviewDateChange=${this._handleRangePreviewChange}
            part="days-view"
            exportparts="days-row, label, label-inner, date-inner, week-number-inner, week-number, date, first, last, selected, inactive, hidden, current, content-vertical, weekend, range, special, disabled, single, preview"
            .active=${this._activeDaysViewIndex === idx}
            .activeDate=${
              // Inactive views read only the month; day 1 spares them a render.
              (idx === this._activeDaysViewIndex ? date : date.set({ date: 1 }))
                .native
            }
            .disabledDates=${this._unreachableDates}
            .hideLeadingDays=${this.hideOutsideDays || idx !== 0}
            .hideTrailingDays=${this.hideOutsideDays || idx !== length}
            .locale=${this.locale}
            .rangePreviewDate=${this._rangePreviewDate?.native}
            .selection=${this.selection}
            .showWeekNumbers=${this.showWeekNumbers}
            .specialDates=${this._specialDates}
            .value=${value}
            .values=${values}
            .weekDayFormat=${format!}
            .weekStart=${weekStart}
          ></igc-days-view>
        </div>
      `
    )}`;
  }

  protected _renderMonthView(): TemplateResult {
    const format = this.formatOptions.month;

    return html`
      ${this._renderNavigation()}
      <igc-months-view
        part="months-view"
        exportparts="months-row, month, selected, month-inner, current"
        @igcChange=${this._handlePeriodChange.bind(this, 'days')}
        .value=${this.activeDate}
        .locale=${this.locale}
        .monthFormat=${format!}
      ></igc-months-view>
    `;
  }

  protected _renderYearView(): TemplateResult {
    return html`
      ${this._renderNavigation()}
      <igc-years-view
        part="years-view"
        exportparts="years-row, year, selected, year-inner, current"
        @igcChange=${this._handlePeriodChange.bind(this, 'months')}
        .value=${this.activeDate}
        .yearsPerPage=${YEARS_PER_PAGE}
      ></igc-years-view>
    `;
  }

  protected override render() {
    const parts = {
      content: true,
      'content-vertical': this._isDayView && this.orientation === 'vertical',
    };

    return html`
      ${this._renderHeader()} ${this._renderActivePeriod()}
      <div ${ref(this._contentRef)} part=${partMap(parts)}>
        ${
          this._isDayView
            ? this._renderDaysView()
            : this._isMonthView
              ? this._renderMonthView()
              : this._isYearView
                ? this._renderYearView()
                : nothing
        }
      </div>
    `;
  }
}

/**
 * Makes `date` the active date of `calendar`. A date in a shown month keeps the months; any other date goes in the
 * first month. For the pickers: the calendar has no public member for it.
 */
export function showDate(
  calendar: IgcCalendarComponent,
  date: Date,
  { first = false }: ShowDateOptions = {}
): void {
  const index = first
    ? 0
    : calendar['_activeDaysViewIndex'] +
      monthOffset(date, calendar['_activeDate']);

  calendar['_activeDaysViewIndex'] =
    index >= 0 && index < Math.max(calendar.visibleMonths, 1) ? index : 0;
  calendar.activeDate = date;
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-calendar': IgcCalendarComponent;
  }
}
