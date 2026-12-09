import type { DateRangeValue } from '../../../components/types.js';
import {
  convertToDate,
  convertToDateRange,
  getDateFormValue,
} from '../../date/converters.js';
import { isEmpty } from '../../utils/arrays.js';
import { asNumber } from '../../utils/math.js';
import { equal } from '../../utils/objects.js';
import type { FormValueType, IgcFormControl } from './types.js';

export type FormValueTransformers<T> = {
  setValue: (value: T) => T;
  getValue: (value: T) => T;
  setDefaultValue: (value: T) => T;
  getDefaultValue: (value: T) => T;
  setFormValue: (value: T, host: IgcFormControl) => FormValueType;
  /** The host properties that `setFormValue` reads. A change of one of them submits again. */
  reads: readonly string[];
  /** Whether two values are the same, for example a value and the reported value. */
  isSameValue: (a: T, b: T) => boolean;
};

export type FormValueConfig<T> = {
  initialValue: T;
  transformers?: Partial<FormValueTransformers<T>>;
};

/**
 * Writes the items of a JSON array attribute, such as a `value` attribute that
 * sets the default value. A malformed attribute writes nothing. Other JSON goes
 * through, as before, so the `asArray` transformer makes one item of a string.
 */
export function readArrayAttribute<T>(
  attribute: string | null,
  write: (items: T[]) => void
): void {
  let items: T[];

  try {
    items = JSON.parse(attribute || '[]');
  } catch {
    return;
  }

  write(items);
}

/** One form entry for each item under `name`; `null` without items or name. */
export function formDataOf(
  name: string | null | undefined,
  items: readonly unknown[]
): FormData | null {
  if (isEmpty(items) || !name) {
    return null;
  }

  const data = new FormData();

  for (const item of items) {
    data.append(name, String(item));
  }

  return data;
}

export const FormValueDefaultTransformers: FormValueTransformers<string> = {
  setValue: (value) => value || '',
  getValue: (value) => value,
  setDefaultValue: (value) => value || '',
  getDefaultValue: (value) => value,
  setFormValue: (value, _) => value || null,
  reads: [],
  isSameValue: Object.is,
};

export const FormValueBooleanTransformers: Partial<
  FormValueTransformers<boolean>
> = {
  setValue: Boolean,
  setDefaultValue: Boolean,
  setFormValue: (checked, host) =>
    checked && 'value' in host ? (host.value as string) || 'on' : null,
  reads: ['value'],
};

export const FormValueNumberTransformers: Partial<
  FormValueTransformers<number>
> = {
  setValue: asNumber,
  setDefaultValue: asNumber,
  setFormValue: (value) => value.toString(),
};

export const FormValueDateTimeTransformers: Partial<
  FormValueTransformers<Date | null>
> = {
  setValue: convertToDate,
  setDefaultValue: convertToDate,
  setFormValue: getDateFormValue,
  isSameValue: equal,
};

export const FormValueDateRangeTransformers: Partial<
  FormValueTransformers<DateRangeValue | null>
> = {
  setValue: convertToDateRange,
  setDefaultValue: convertToDateRange,
  isSameValue: equal,
  reads: ['name'],
  setFormValue: (value, host) => {
    if (!host.name) {
      return null;
    }
    const start = value?.start?.toISOString();
    const end = value?.end?.toISOString();

    const formData = new FormData();

    if (start) {
      formData.append(`${host.name}-start`, start);
    }
    if (end) {
      formData.append(`${host.name}-end`, end);
    }

    return formData;
  },
};

/* blazorSuppress */
export const FormValueFileListTransformers: FormValueTransformers<FileList | null> =
  {
    setValue: (value) => value || null,
    getValue: (value) => value,
    // No default selection: a form reset always clears the files.
    setDefaultValue: () => null,
    getDefaultValue: (value) => value,
    setFormValue: (files, host) => {
      if (!(host.name && files)) {
        return null;
      }

      const formData = new FormData();
      for (const file of files) {
        formData.append(host.name, file);
      }

      return formData;
    },
    reads: ['name'],
    isSameValue: Object.is,
  };

export const FormValueSelectTransformers: Partial<
  FormValueTransformers<string | undefined>
> = {
  setValue: (value) => value || undefined,
  setDefaultValue: (value) => value || undefined,
};
