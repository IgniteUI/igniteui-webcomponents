import {
  localizeMessage,
  maxDateValidator,
  minDateValidator,
  requiredValidator,
  type Validator,
} from '#internals/validators.js';
import { isDateInRanges } from '../calendar/helpers.js';
import type IgcDatePickerComponent from './date-picker.js';

export const datePickerValidators: Validator<IgcDatePickerComponent>[] = [
  requiredValidator,
  minDateValidator,
  maxDateValidator,
  {
    key: 'badInput',
    message: (host, formatValue) =>
      localizeMessage(
        host,
        formatValue,
        'disabled_date_validation_error',
        host.value
      ),
    isValid: ({ value, disabledDates }) =>
      value && disabledDates ? !isDateInRanges(value, disabledDates) : true,
    reads: ['disabledDates'],
  },
];
