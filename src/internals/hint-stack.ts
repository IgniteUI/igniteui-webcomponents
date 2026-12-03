import { isServer } from 'lit';
import { escapeKey, isKey } from './controllers/keys.js';
import { isEmpty, lastOf } from './utils/arrays.js';
import { toggleEventListener } from './utils/events.js';

type HintHideCallback = () => unknown;

/**
 * The open hints of the page, such as tooltips, in the order they opened.
 * The `Escape` key hides the newest one.
 */
class HintStack {
  private readonly _collection = new Map<HTMLElement, HintHideCallback>();

  private _syncListener(): void {
    /* c8 ignore next 3 */
    if (isServer) {
      return;
    }

    toggleEventListener(
      globalThis,
      !isEmpty(this._collection),
      'keydown',
      this
    );
  }

  /** Adds an open hint. A hint that is already in the stack keeps its place. */
  public add(hint: HTMLElement, hideCallback: HintHideCallback): void {
    if (this._collection.has(hint)) {
      return;
    }

    this._collection.set(hint, hideCallback);
    this._syncListener();
  }

  public remove(hint: HTMLElement): void {
    if (this._collection.delete(hint)) {
      this._syncListener();
    }
  }

  /** @internal */
  public handleEvent(event: KeyboardEvent): void {
    if (isKey(event, escapeKey)) {
      // The last registered hint is the last one shown.
      lastOf(Array.from(this._collection.values()))?.();
    }
  }
}

const hintStack = new HintStack();
export default hintStack;
