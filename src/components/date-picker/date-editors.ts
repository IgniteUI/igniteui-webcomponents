import { editorEdit } from '../date-time-input/date-time-input.base.js';
import type IgcDateTimeInputComponent from '../date-time-input/date-time-input.js';
import type { PickerEditor, PickerEditors } from './date-picker.base.js';

/** The editor of the date picker: one date-time input, or none before the first render. */
class DateEditors implements PickerEditors<Date> {
  private readonly _input: IgcDateTimeInputComponent | null;

  constructor(input: IgcDateTimeInputComponent | null) {
    this._input = input;
  }

  public editors(): PickerEditor[] {
    return this._input ? [this._input] : [];
  }

  public typed(): Date | null {
    return this._input?.[editorEdit].typed() ?? null;
  }

  public typedDate(): Date | null {
    return this.typed();
  }

  public selection(value: Date | null): Date | null {
    const selection = this._input?.[editorEdit].selection();
    return selection === undefined ? value : selection;
  }

  public committed(): Date | null {
    return this._input?.value ?? null;
  }

  public write(value: Date | null): void {
    if (this._input) {
      this._input.value = value;
    }
  }

  public endEdit(): void {
    this._input?.[editorEdit].end();
  }

  public focusAfterPick(): void {
    this._input?.focus();
    this._input?.select();
  }
}

/** The editors of a date picker with `input`. */
export function dateEditors(
  input: IgcDateTimeInputComponent | null
): PickerEditors<Date> {
  return new DateEditors(input);
}
