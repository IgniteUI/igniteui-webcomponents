import { firstOf } from '#internals/utils/arrays.js';
import type {
  EditorLayout,
  PickerEditor,
} from '../date-picker/date-picker.base.js';
import { editorEdit } from '../date-time-input/date-time-input.base.js';
import IgcDateTimeInputComponent from '../date-time-input/date-time-input.js';
import type { DateRangeValue } from '../types.js';
import IgcDateRangeInputComponent from './date-range-input.js';

/** The editors of the active range picker layout. Each instance reads its render root once. */
export type RangeEditors = EditorLayout<DateRangeValue>;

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

  /** The ends keep the typed order. */
  public selection(value: DateRangeValue | null): DateRangeValue | null {
    return this._input ? this._input[editorEdit].selection(value) : value;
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
    read: (input: IgcDateTimeInputComponent) => Date | null
  ): DateRangeValue {
    const [start, end] = this._inputs;
    return {
      start: start ? read(start) : null,
      end: end ? read(end) : null,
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
      this._inputs
        .find((input) => input === target)
        ?.[editorEdit].typedDate() ?? null
    );
  }

  public selection(value: DateRangeValue | null): DateRangeValue | null {
    const [startInput, endInput] = this._inputs;

    if (!(startInput && endInput)) {
      return value;
    }

    const start = value?.start ?? null;
    const end = value?.end ?? null;
    const range = {
      start: startInput[editorEdit].selection(start),
      end: endInput[editorEdit].selection(end),
    };

    // Without an edit, each end is the end of `value`.
    return range.start === start && range.end === end ? value : range;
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
