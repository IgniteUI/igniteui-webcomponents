import {
  getI18nManager,
  type IValidationResourceStrings,
  ValidationResourceStringsEN,
} from 'igniteui-i18n-core';
import { isDateExceedingMax, isDateLessThanMin } from './date/compare.js';
import { CalendarDay } from './date/model.js';
import { getHostLocale } from './i18n/i18n-controller.js';
import { asNumber, numberOfDecimals, roundPrecise } from './utils/math.js';
import { formatString } from './utils/strings.js';
import { isDefined } from './utils/types.js';

/** Formats a message value that is not a number, such as a date bound. */
type MessageValueFormatter = (value: unknown, locale: string) => string;

type ValidatorHandler<T> = (host: T) => boolean;
type ValidatorMessageFormat<T> = (
  host: T & Node,
  formatValue: MessageValueFormatter
) => string;

/** @hidden */
export interface Validator<T = any> {
  key: keyof ValidityStateFlags;
  message: string | ValidatorMessageFormat<T>;
  isValid: ValidatorHandler<T>;
}

/**
 * The validation message `key` in the locale of the host. A number takes the
 * number format of the locale, any other value goes through `formatValue`. It lives
 * here, so a control without validators does not bundle the strings.
 */
export function localizeMessage(
  host: Node,
  formatValue: MessageValueFormatter,
  key: keyof IValidationResourceStrings,
  ...values: unknown[]
): string {
  const locale = getHostLocale(host);
  const strings = getI18nManager().getCurrentResourceStrings(locale);

  return formatString(
    strings[key] || ValidationResourceStringsEN[key]!,
    ...values.map((value) =>
      typeof value === 'number'
        ? value.toLocaleString(locale, {
            useGrouping: false,
            maximumFractionDigits: 20,
          })
        : formatValue(value, locale)
    )
  );
}

const emailRegex =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

export const requiredValidator: Validator<{
  required: boolean;
  value?: unknown;
}> = {
  key: 'valueMissing',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'required_validation_error'),
  isValid: ({ required, value }) => (required ? !!value : true),
};

export const requiredBooleanValidator: Validator<{
  required: boolean;
  checked: boolean;
}> = {
  key: 'valueMissing',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'required_validation_error'),
  isValid: ({ required, checked }) => (required ? checked : true),
};

export const minLengthValidator: Validator<{
  minLength?: number;
  value: string;
}> = {
  key: 'tooShort',
  message: (host, formatValue) =>
    localizeMessage(
      host,
      formatValue,
      'min_length_validation_error',
      host.minLength
    ),
  isValid: ({ minLength, value }) =>
    minLength && value ? value.length >= asNumber(minLength) : true,
};

export const maxLengthValidator: Validator<{
  maxLength?: number;
  value: string;
}> = {
  key: 'tooLong',
  message: (host, formatValue) =>
    localizeMessage(
      host,
      formatValue,
      'max_length_validation_error',
      host.maxLength
    ),
  isValid: ({ maxLength, value }) =>
    maxLength && value ? value.length <= asNumber(maxLength) : true,
};

/**
 * Compiles `pattern` as a native control does: it must match the whole value,
 * it uses the `v` flag, and an invalid pattern sets no constraint.
 */
function compilePattern(pattern: string): RegExp | null {
  try {
    return new RegExp(`^(?:${pattern})$`, 'v');
  } catch {
    return null;
  }
}

export const patternValidator: Validator<{ pattern?: string; value: string }> =
  {
    key: 'patternMismatch',
    message: (host, formatValue) =>
      localizeMessage(host, formatValue, 'pattern_validation_error'),
    isValid: ({ pattern, value }) =>
      pattern && value ? (compilePattern(pattern)?.test(value) ?? true) : true,
  };

export const minValidator: Validator<{
  min?: number;
  value: number | string;
}> = {
  key: 'rangeUnderflow',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'min_validation_error', host.min),
  isValid: ({ min, value }) =>
    isDefined(value) && value !== '' && isDefined(min)
      ? asNumber(value) >= asNumber(min)
      : true,
};

export const maxValidator: Validator<{
  max?: number;
  value: number | string;
}> = {
  key: 'rangeOverflow',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'max_validation_error', host.max),
  isValid: ({ max, value }) =>
    isDefined(value) && value !== '' && isDefined(max)
      ? asNumber(value) <= asNumber(max)
      : true,
};

export const stepValidator: Validator<{
  min?: number;
  step?: number;
  value: number | string;
}> = {
  key: 'stepMismatch',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'step_validation_error'),
  isValid: ({ min, step, value }) => {
    if (isDefined(value) && value !== '' && isDefined(step)) {
      const _value = asNumber(value) - asNumber(min);
      const _step = asNumber(step);
      const magnitude = numberOfDecimals(_step) + 1;
      const rem = roundPrecise(
        Math.abs(_value - _step * Math.round(_value / _step)),
        magnitude
      );

      return !rem;
    }
    return true;
  },
};

export const emailValidator = {
  key: 'typeMismatch',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'email_validation_error'),
  isValid: ({ value }) => (value ? emailRegex.test(value) : true),
} satisfies Validator<{ value: string }>;

export const urlValidator = {
  key: 'typeMismatch',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'url_validation_error'),
  isValid: ({ value }) => (value ? URL.canParse(value) : true),
} satisfies Validator<{ value: string }>;

export const minDateValidator: Validator<{
  value?: Date | null;
  min?: Date | null;
}> = {
  key: 'rangeUnderflow',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'min_validation_error', host.min),
  isValid: ({ value, min }) =>
    value && min ? CalendarDay.compare(value, min) >= 0 : true,
};

export const maxDateValidator: Validator<{
  value?: Date | null;
  max?: Date | null;
}> = {
  key: 'rangeOverflow',
  message: (host, formatValue) =>
    localizeMessage(host, formatValue, 'max_validation_error', host.max),
  isValid: ({ value, max }) =>
    value && max ? CalendarDay.compare(value, max) <= 0 : true,
};

/** A host that compares bounds at the granularity of its own format. */
interface DatePartsHost {
  hasDateParts(): boolean;
  hasTimeParts(): boolean;
}

/** Compares a date with a bound at the granularity of the host format. */
type DateBoundComparer = (
  date: Date,
  bound: Date,
  hasTimeParts: boolean,
  hasDateParts: boolean
) => boolean;

/**
 * Returns `true` when no value of the host exceeds `bound`. An unset bound
 * and an empty value both pass.
 */
function isWithinBound<T extends DatePartsHost>(
  host: T,
  bound: Date | null | undefined,
  values: (Date | null | undefined)[],
  exceeds: DateBoundComparer
): boolean {
  return bound
    ? values.every(
        (date) =>
          !date ||
          !exceeds(date, bound, host.hasTimeParts(), host.hasDateParts())
      )
    : true;
}

/**
 * Creates a `rangeUnderflow` validator for the `min` bound of a host.
 * The comparison follows the host format: day granularity without time
 * parts, time-of-day granularity without date parts. Empty slots from
 * `resolveValues` are skipped, so a partial range validates only its ends.
 */
export function createMinDateTimeValidator<
  T extends DatePartsHost & { min?: Date | null },
>(resolveValues: (host: T) => (Date | null | undefined)[]): Validator<T> {
  return {
    key: 'rangeUnderflow',
    message: (host, formatValue) =>
      localizeMessage(host, formatValue, 'min_validation_error', host.min),
    isValid: (host) =>
      isWithinBound(host, host.min, resolveValues(host), isDateLessThanMin),
  };
}

/**
 * Creates a `rangeOverflow` validator for the `max` bound of a host.
 * See {@link createMinDateTimeValidator}.
 */
export function createMaxDateTimeValidator<
  T extends DatePartsHost & { max?: Date | null },
>(resolveValues: (host: T) => (Date | null | undefined)[]): Validator<T> {
  return {
    key: 'rangeOverflow',
    message: (host, formatValue) =>
      localizeMessage(host, formatValue, 'max_validation_error', host.max),
    isValid: (host) =>
      isWithinBound(host, host.max, resolveValues(host), isDateExceedingMax),
  };
}
