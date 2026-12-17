import {
  isDateExceedingMax,
  isDateLessThanMin,
} from '#internals/date/compare.js';
import {
  localizeMessage,
  requiredValidator,
  type Validator,
} from '#internals/validators.js';
import type IgcDateTimeInputComponent from './date-time-input.js';
import {
  formatHasDateParts,
  formatHasTimeParts,
} from './datetime-mask-parser.js';

type DateBoundHost = {
  inputFormat: string;
  min?: Date | null;
  max?: Date | null;
};

/** The validity flag and the comparison of each bound. */
const dateBounds = {
  min: { key: 'rangeUnderflow', exceeds: isDateLessThanMin },
  max: { key: 'rangeOverflow', exceeds: isDateExceedingMax },
} as const;

/**
 * Creates the validators of the `min` and `max` bounds of a host. They compare
 * at the granularity of the input format: by day without time parts, by time
 * of day without date parts. They skip the empty slots from `resolveDates`, so
 * a partial range validates only its ends. `formatAliases` names the other
 * properties that set the format.
 */
export function createDateBoundValidators<T extends DateBoundHost>(
  resolveDates: (host: T) => (Date | null | undefined)[],
  formatAliases: readonly (keyof T & string)[] = []
): Validator<T>[] {
  return (['min', 'max'] as const).map((bound) => {
    const { key, exceeds } = dateBounds[bound];

    return {
      key,
      message: (host, formatValue) =>
        localizeMessage(
          host,
          formatValue,
          `${bound}_validation_error`,
          host[bound]
        ),
      isValid: (host) => {
        const limit = host[bound];

        return (
          !limit ||
          resolveDates(host).every(
            (date) =>
              !date ||
              !exceeds(
                date,
                limit,
                formatHasTimeParts(host.inputFormat),
                formatHasDateParts(host.inputFormat)
              )
          )
        );
      },
      reads: [bound, 'inputFormat', ...formatAliases],
    };
  });
}

const singleDate = ({ value }: IgcDateTimeInputComponent): (Date | null)[] => [
  value,
];

export const dateTimeInputValidators: Validator<IgcDateTimeInputComponent>[] = [
  requiredValidator,
  // The deprecated `mask` sets the format too.
  ...createDateBoundValidators(singleDate, ['mask']),
];
