/**
 * `at-once` commits and reports each calendar selection. `on-confirm` keeps it as a
 * draft until Done; Cancel or Escape restores the value from before the draft.
 */
export type CommitPolicy = 'at-once' | 'on-confirm';

/** A value and its range key. */
type KeyedValue<T, K> = {
  readonly value: T | null;
  readonly key: K | null;
};

/** A write of a value with its key, or without one for the key rules of `_write`. */
type KeyedWrite<T, K> = {
  readonly value: T | null;
  readonly key?: K | null;
};

export type CommitSessionHost<T, K> = {
  readonly policy: () => CommitPolicy;
  readonly read: () => T | null;
  /** Writes the value without events, as a change that waits for a report. */
  readonly write: (value: T | null) => void;
  /** Writes a value from code without events, in the write origin of the caller. */
  readonly assign: (value: T | null) => void;
  /** Compares values as the reported value does. */
  readonly same: (a: T | null, b: T | null) => boolean;
  readonly keyChanged: () => void;
  /** Reports a changed key, before `report`. */
  readonly reportKey: (key: K | null) => void;
  /**
   * Reports the value with `igcChange` when it differs from the reported
   * value, or always with `force`. The host keeps the reported value.
   */
  readonly report: (force: boolean) => void;
};

/**
 * Decides when a picker commits its value and reports it with `igcChange`.
 * It also carries the range key of the value: a draft, a revert and a report treat both as one.
 */
export class CommitSession<T, K> {
  private readonly _host: CommitSessionHost<T, K>;
  private _key: K | null = null;
  private _reported: KeyedValue<T, K> = { value: null, key: null };
  /** The value and the key before the draft; `undefined` without a draft. */
  private _revertPoint?: KeyedValue<T, K>;

  constructor(host: CommitSessionHost<T, K>) {
    this._host = host;
  }

  /** The key of the range that set the value, or `null`. */
  public get key(): K | null {
    return this._key;
  }

  /** The value and the key of the last report, or of the last set from code. */
  public get reported(): KeyedValue<T, K> {
    return this._reported;
  }

  /** Whether `key` is the current or the reported key, with a value that `keeps` accepts. */
  public holdsKey(key: K | null, keeps: (value: T | null) => boolean): boolean {
    return (
      (key === this._key && keeps(this._host.read())) ||
      (key === this._reported.key && keeps(this._reported.value))
    );
  }

  /** A value from code: ends the draft and commits without a report. */
  public setFromCode(value: T | null, key?: K | null): void {
    this._revertPoint = undefined;
    this._write(this._host.assign, { value, key });
    this._reported = this._snapshot();
  }

  /** A key from code without a value: ends a draft with its value, else commits only the key. */
  public setKeyFromCode(key: K | null): void {
    if (this._revertPoint) {
      this.setFromCode(this._host.read(), key);
      return;
    }

    this._setKey(key);
    this._reported = { value: this._reported.value, key };
  }

  /** Under `at-once`, reports each pick, also an unchanged one. */
  public pick(value: T | null, key?: K | null): void {
    if (this._host.policy() === 'at-once') {
      this._revertPoint = undefined;
      this._write(this._host.write, { value, key });
      this._report(true);
      return;
    }

    this._revertPoint ??= this._snapshot();
    this._write(this._host.write, { value, key });
  }

  /** Done, or a close of the dialog on its own user action. */
  public confirm(): void {
    if (this._host.policy() === 'on-confirm') {
      this._revertPoint = undefined;
      this._report(false);
    }
  }

  /** Cancel or Escape. */
  public cancel(): void {
    const point = this._revertPoint;

    if (point) {
      this._write(this._host.write, point);
      this._revertPoint = undefined;
    }
  }

  public commitEdit(value: T | null): void {
    this._revertPoint = undefined;
    this._write(this._host.write, { value });
    this._report(false);
  }

  /** The clear is reported on blur, or by the editor commit that follows it. */
  public clear(): void {
    this._revertPoint = undefined;
    this._write(this._host.write, { value: null });
  }

  /** Reports what no other action reported, but never a draft. */
  public blur(): void {
    if (this._revertPoint === undefined) {
      this._report(false);
    }
  }

  private _snapshot(): KeyedValue<T, K> {
    return { value: this._host.read(), key: this._key };
  }

  /**
   * Without a key, keeps the key for the same value, brings back the reported key for the
   * reported value, and clears it for another value.
   */
  private _write(
    hostWrite: (value: T | null) => void,
    { value, key }: KeyedWrite<T, K>
  ): void {
    const host = this._host;
    const previous = host.read();
    hostWrite(value);

    if (key !== undefined) {
      this._setKey(key);
      return;
    }

    const reported = this._reported;

    // No key to keep, as for a single date.
    if (this._key === null && reported.key === null) return;

    const current = host.read();
    this._setKey(
      host.same(current, reported.value)
        ? reported.key
        : host.same(current, previous)
          ? this._key
          : null
    );
  }

  private _setKey(key: K | null): void {
    if (key !== this._key) {
      this._key = key;
      this._host.keyChanged();
    }
  }

  /** Commits before the events, so a set from code in their handlers wins. */
  private _report(force: boolean): void {
    const keyChanged = this._key !== this._reported.key;
    this._reported = this._snapshot();

    if (keyChanged) {
      this._host.reportKey(this._key);
    }
    this._host.report(force);
  }
}
