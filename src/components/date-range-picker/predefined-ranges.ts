import type { IDateRangePickerResourceStrings } from 'igniteui-i18n-core';
import { CalendarDay } from '#internals/date/model.js';
import { getWeekDayNumber, weekStartOf } from '../calendar/helpers.js';
import type { WeekDays } from '../calendar/types.js';
import type {
  CustomDateRange,
  DateRangeValue,
  PredefinedRangeKey,
} from './date-range-picker.js';

/** Without a day, a built-in range reads today, so it follows the day past midnight. */
export type RangeChip = {
  key: string;
  label: string;
  getDateRange: (today?: CalendarDay) => DateRangeValue;
};

/** The settings of the chips, on the area and on the picker. */
type RangeSource = {
  usePredefinedRanges: boolean;
  predefinedRanges: PredefinedRangeKey[];
  customRanges: CustomDateRange[];
  resourceStrings: Pick<
    IDateRangePickerResourceStrings,
    `date_range_picker_${PredefinedRangeKey}`
  >;
  weekStart: WeekDays;
};

/** The internal `igcRangeSelect` event: `detail` is the range, `key` names the chip. */
export type RangeSelectEvent = CustomEvent<DateRangeValue> & {
  readonly key: string;
};

function dayRange(start: CalendarDay, end: CalendarDay): DateRangeValue {
  return { start: start.native, end: end.native };
}

function quarterStart(day: CalendarDay): CalendarDay {
  return day.set({ month: Math.floor(day.month / 3) * 3, date: 1 });
}

function wholeYear(day: CalendarDay): DateRangeValue {
  return dayRange(
    day.set({ month: 0, date: 1 }),
    day.set({ month: 11, date: 31 })
  );
}

/** The range of each built-in key. `weekStart` is a day number, Sunday = 0. */
const PREDEFINED_RANGES: Record<
  PredefinedRangeKey,
  (today: CalendarDay, weekStart: number) => DateRangeValue
> = {
  today: (today) => dayRange(today, today),
  yesterday: (today) => {
    const day = today.add('day', -1);
    return dayRange(day, day);
  },
  last7Days: (today) => dayRange(today.add('day', -6), today),
  last30Days: (today) => dayRange(today.add('day', -29), today),
  lastWeek: (today, weekStart) => {
    const start = weekStartOf(today, weekStart).add('day', -7);
    return dayRange(start, start.add('day', 6));
  },
  currentMonth: (today) => {
    const start = today.set({ date: 1 });
    return dayRange(start, start.add('month', 1).add('day', -1));
  },
  lastMonth: (today) => {
    const end = today.set({ date: 1 }).add('day', -1);
    return dayRange(end.set({ date: 1 }), end);
  },
  currentQuarter: (today) => {
    const start = quarterStart(today);
    return dayRange(start, start.add('quarter', 1).add('day', -1));
  },
  lastQuarter: (today) => {
    const end = quarterStart(today).add('day', -1);
    return dayRange(quarterStart(end), end);
  },
  quarterToDate: (today) => dayRange(quarterStart(today), today),
  currentYear: wholeYear,
  lastYear: (today) => wholeYear(today.add('year', -1)),
  yearToDate: (today) => dayRange(today.set({ month: 0, date: 1 }), today),
};

export function isPredefinedRangeKey(key: string): key is PredefinedRangeKey {
  return Object.hasOwn(PREDEFINED_RANGES, key);
}

/** The built-in ranges of `keys`, in order, without unknown keys and repeats. */
export function getPredefinedRanges(
  source: RangeSource,
  keys: Iterable<string>
): RangeChip[] {
  const weekStart = getWeekDayNumber(source.weekStart);

  return Array.from(new Set(keys))
    .filter(isPredefinedRangeKey)
    .map((key) => ({
      key,
      label: source.resourceStrings[`date_range_picker_${key}`]!,
      getDateRange: (today = CalendarDay.today) =>
        PREDEFINED_RANGES[key](today, weekStart),
    }));
}

/** `??` also covers a `null` key from JSON. */
const customKey = (range: CustomDateRange) => range.key ?? range.label;

export function fromCustom(range: CustomDateRange): RangeChip {
  return {
    key: customKey(range),
    label: range.label,
    getDateRange: () =>
      range.getDateRange?.() ?? range.dateRange ?? { start: null, end: null },
  };
}

/**
 * The range of `key`, also of a built-in range that does not show. A built-in
 * range wins over a custom range with its key only while it shows.
 */
export function findRangeChip(
  source: RangeSource,
  key: string
): RangeChip | undefined {
  const [builtIn] = getPredefinedRanges(source, [key]);
  const range = source.customRanges.find((range) => customKey(range) === key);
  const custom = range && fromCustom(range);
  const shows =
    source.usePredefinedRanges &&
    source.predefinedRanges.includes(key as PredefinedRangeKey);

  return shows ? (builtIn ?? custom) : (custom ?? builtIn);
}
