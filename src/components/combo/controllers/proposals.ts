import type { WriteOrigin } from '#internals/mixins/forms/types.js';
import {
  keepUserChangeWhile,
  unmarkUserChange,
} from '#internals/user-change.js';
import { isEmpty, sameItems } from '#internals/utils/arrays.js';
import type IgcComboComponent from '../combo.js';
import type { ComboValue, IgcComboChangeEventArgs, Item } from '../types.js';
import type { ComboSelection, ComboSelectionChange } from './selection.js';

/** The fields of the combo that the proposals read. */
export type ComboProposalsHost<T extends object> = Element &
  Pick<
    IgcComboComponent<T>,
    'emitEvent' | 'value' | 'pendingValue' | 'singleSelect'
  >;

/** The steps of the combo that a proposal runs. */
export interface ComboProposalsPort {
  /** Runs `write` as a write of the user, which marks a user change. */
  userWrite<R>(write: () => R): R;
  /** Clears the search text. With `emit`, a text sends `igcSearchInput` first. */
  clearSearch(emit: boolean): void;
  /** In single selection, shows the text of the selection in the main input. */
  showText(): void;
}

/** A change from code applies at once. A change by the user sends its event first. */
type ChangeOrigin = Extract<WriteOrigin, 'user' | 'code'>;

/**
 * Runs each change of the selection from a {@link ComboSelection} proposal to
 * its apply. A change from code applies at once. A change by the user is a
 * user write with a cancelable `igcChange`, or `igcPendingChange` for the
 * pending selection. A cancel shows the selection again.
 */
export class ComboProposals<T extends object> {
  private readonly _host: ComboProposalsHost<T>;
  private readonly _selection: ComboSelection<T>;
  private readonly _port: ComboProposalsPort;

  constructor(
    host: ComboProposalsHost<T>,
    selection: ComboSelection<T>,
    port: ComboProposalsPort
  ) {
    this._host = host;
    this._selection = selection;
    this._port = port;
  }

  //#region Code intents

  /** `select()`: values or objects, or all without items. */
  public select(items?: Item<T> | Item<T>[]): void {
    this._applyChange(this._selection.propose(items, 'selection'), 'code');
  }

  /** `deselect()`: values or objects, or all without items. */
  public deselect(items?: Item<T> | Item<T>[]): void {
    this._applyChange(this._selection.propose(items, 'deselection'), 'code');
  }

  /** `selectAllItems()`: the records of the list. */
  public selectRecords(records: T[]): void {
    this._applyChange(
      this._selection.proposeRecords(records, 'selection'),
      'code'
    );
  }

  /** `deselectAllItems()`: the records of the list. */
  public deselectRecords(records: T[]): void {
    this._applyChange(
      this._selection.proposeRecords(records, 'deselection'),
      'code'
    );
  }

  /** `commitSelection()`: applies the pending selection. */
  public commit(): void {
    const change = this._selection.proposeCommit();

    if (change) {
      this._applyChange(change, 'code');
    }
  }

  //#endregion

  //#region User intents

  /** A click or Space on an option: toggles its records. */
  public userToggle(records: T[]): void {
    this._applyUserChange(this._selection.proposeRecords(records, 'toggle'));
  }

  /** Enter or Tab on an option in single selection: selects its records. */
  public userPick(records: T[]): void {
    this._applyUserChange(this._selection.proposeRecords(records, 'selection'));
  }

  /** The clear icon, or Escape on a closed list. */
  public userClear(): void {
    this._port.userWrite(() => {
      if (this._host.singleSelect) {
        this._port.clearSearch(true);

        if (isEmpty(this._host.value)) {
          this._resync();
        } else {
          this._applyChange(this._proposeClear(), 'user');
        }
      } else if (
        // Not a deselection proposal, which changes only the pending
        // selection. The clear empties `value`, the pending selection and the
        // values without a record.
        this._emit({
          newValue: [],
          items: this._selection.selected,
          type: 'deselection',
        })
      ) {
        this._selection.assign([]);
      }

      this._keepUserChangeFor([]);
    });
  }

  /** Typing in single selection: clears the selection and keeps the typed text. */
  public userClearTyped(): void {
    if (!isEmpty(this._host.value)) {
      this._applyUserChange(this._proposeClear(), true);
    }
  }

  /**
   * Enter or Apply in the confirm mode: applies the pending selection with one
   * `igcChange` of the `commit` type.
   * @returns Whether the pending selection is applied, also when nothing changes.
   */
  public userCommit(): boolean {
    const change = this._selection.proposeCommit();
    return !change || this._applyUserChange(change);
  }

  //#endregion

  /** Applies `change` as a user write. */
  private _applyUserChange(
    change: ComboSelectionChange<T>,
    keepText = false
  ): boolean {
    return this._port.userWrite(() => {
      const applied = this._applyChange(change, 'user', keepText);

      this._keepUserChangeFor(change.newValue);
      return applied;
    });
  }

  /**
   * Applies `change`. From the user, a cancelable event comes first, and a
   * cancel shows the selection again, unless `keepText`.
   * @returns Whether the change was applied.
   */
  private _applyChange(
    change: ComboSelectionChange<T>,
    origin: ChangeOrigin,
    keepText = false
  ): boolean {
    const user = origin === 'user';
    const pending = change.kind !== 'commit' && this._selection.hasPending;

    if (user && !this._emit(change, pending)) {
      if (!keepText) {
        this._resync();
      }

      return false;
    }

    // Its `igcSearchInput` precedes the change, as with the clear icon.
    if (change.kind === 'records' && change.replaces) {
      this._port.clearSearch(user);
    }

    if (this._selection.apply(change, { keepText }) && !keepText) {
      this._port.showText();
    }

    return true;
  }

  /** Without items, so a key that is an object is not read as a record. */
  private _proposeClear(): ComboSelectionChange<T> {
    return this._selection.propose(undefined, 'deselection');
  }

  private _resync(): void {
    if (this._selection.resync()) {
      this._port.showText();
    }
  }

  /** Sends `igcPendingChange` for a change of the pending selection, else `igcChange`. */
  private _emit(
    { newValue, items, type }: IgcComboChangeEventArgs<T>,
    pending = false
  ): boolean {
    return this._host.emitEvent(pending ? 'igcPendingChange' : 'igcChange', {
      cancelable: true,
      detail: { newValue, items, type },
    });
  }

  /**
   * Keeps the user change while the list shows `newValue`. A cancel or a value
   * from the handler ends it now, a later value from code on the next check.
   * The check of the form write does not fit: it compares `value`, which a
   * pending change keeps, and it reads the value after the handler.
   */
  private _keepUserChangeFor(newValue: ComboValue<T>[]): void {
    const shown = () => sameItems(this._host.pendingValue, newValue);

    if (shown()) {
      keepUserChangeWhile(this._host, shown);
    } else {
      unmarkUserChange(this._host);
    }
  }
}
