import { editorEdit } from '../date-time-input/date-time-input.base.js';
import type IgcDateTimeInputComponent from '../date-time-input/date-time-input.js';
import type { EditorLayout, PickerEditor } from './date-picker.base.js';

/** The one date-time input of the date picker, none before the first render. */
export class DateEditors implements EditorLayout<Date> {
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
    return this._input?.[editorEdit].typedDate() ?? null;
  }

  public selection(value: Date | null): Date | null {
    return this._input ? this._input[editorEdit].selection(value) : value;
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
