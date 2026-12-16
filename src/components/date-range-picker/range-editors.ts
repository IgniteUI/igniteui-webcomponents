import { firstOf } from '#internals/utils/arrays.js';
import type {
  PickerEditor,
  PickerEditors,
} from '../date-picker/date-picker.base.js';
import { editorEdit } from '../date-time-input/date-time-input.base.js';
import IgcDateTimeInputComponent from '../date-time-input/date-time-input.js';
import type { DateRangeValue } from '../types.js';
import IgcDateRangeInputComponent from './date-range-input.js';

/** The editors of the active range picker layout. Each instance reads its render root once. */
export type RangeEditors = PickerEditors<DateRangeValue>;

class SingleInputEditors implements RangeEditors {
  private readonly _input: IgcDateRangeInputComponent | null;

  constructor(root: ParentNode | undefined) {
    this._input =
      root?.querySelector(IgcDateRangeInputComponent.tagName) ?? null;
  }

  public editors(): PickerEditor[] {
    const input = this._input;
    return input ? [input] : [];
  }

  /** `null` until both ends are complete. */
  public typed(): DateRangeValue | null {
    return this._input?.[editorEdit].typed() ?? null;
  }

  /** The end at the caret. */
  public typedDate(): Date | null {
    return this._input?.[editorEdit].typedDate() ?? null;
  }

  /** An incomplete end keeps its last complete date, a blank end is `null`. The ends keep the typed order. */
  public selection(value: DateRangeValue | null): DateRangeValue | null {
    const selection = this._input?.[editorEdit].selection();
    return selection === undefined ? value : selection;
  }

  public committed(): DateRangeValue | null {
    return this._input?.value ?? null;
  }

  public write(value: DateRangeValue | null): void {
    if (this._input) {
      this._input.value = value;
    }
  }

  public endEdit(): void {
    this._input?.[editorEdit].end();
  }

  public focusAfterPick(): void {
    this._input?.focus();
  }
}

class TwoInputEditors implements RangeEditors {
  private readonly _inputs: IgcDateTimeInputComponent[];

  constructor(root: ParentNode | undefined) {
    this._inputs = root
      ? Array.from(root.querySelectorAll(IgcDateTimeInputComponent.tagName))
      : [];
  }

  private _readEnds(
    read: (
      input: IgcDateTimeInputComponent,
      end: keyof DateRangeValue
    ) => Date | null
  ): DateRangeValue {
    const [start, end] = this._inputs;
    return {
      start: start ? read(start, 'start') : null,
      end: end ? read(end, 'end') : null,
    };
  }

  public editors(): PickerEditor[] {
    return this._inputs;
  }

  /** An incomplete end is `null`. */
  public typed(): DateRangeValue {
    return this._readEnds((input) => input[editorEdit].typed());
  }

  public typedDate(target: PickerEditor): Date | null {
    return (
      this._inputs.find((input) => input === target)?.[editorEdit].typed() ??
      null
    );
  }

  /** Each end that has an edit takes its edit selection. */
  public selection(value: DateRangeValue | null): DateRangeValue | null {
    const edits = this._inputs.map((input) => input[editorEdit].selection());

    if (edits.every((edit) => edit === undefined)) {
      return value;
    }

    const [start, end] = edits;
    return {
      start: start === undefined ? (value?.start ?? null) : start,
      end: end === undefined ? (value?.end ?? null) : end,
    };
  }

  public committed(): DateRangeValue {
    return this._readEnds((input) => input.value);
  }

  public write(value: DateRangeValue | null): void {
    const [start, end] = this._inputs;

    if (start && end) {
      start.value = value?.start ?? null;
      end.value = value?.end ?? null;
    }
  }

  public endEdit(): void {
    for (const input of this._inputs) {
      input[editorEdit].end();
    }
  }

  public focusAfterPick(): void {
    firstOf(this._inputs)?.select();
  }
}

/** The editors in `root` of the layout that `useTwoInputs` selects. */
export function rangeEditors(
  root: ParentNode | undefined,
  useTwoInputs: boolean
): RangeEditors {
  return useTwoInputs
    ? new TwoInputEditors(root)
    : new SingleInputEditors(root);
}
