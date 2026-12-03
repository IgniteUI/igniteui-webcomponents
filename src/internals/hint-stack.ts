import { isServer } from 'lit';
import { escapeKey, isKey } from './controllers/keys.js';
import { isEmpty, lastOf } from './utils/arrays.js';
import { containsComposed } from './utils/dom.js';
import { toggleEventListener } from './utils/events.js';

/** Closes a hint for the user, as the `Escape` key does. */
type HintDismissCallback = () => unknown;

/** Gives the source of a hint that previews a source, such as a hover card. */
type HintSourceCallback = () => Element | null | undefined;

type HintEntry = {
  dismiss: HintDismissCallback;
  source?: HintSourceCallback;
};

/**
 * The open hints of the page, such as tooltips, in the order they opened. It
 * follows the rules of the native `popover="hint"`:
 *
 * - A hint that the user shows closes the other hints, except the ones that
 *   hold its anchor. See {@link HintStack.dismissOthers}.
 * - The `Escape` key closes the newest hint and ends there, so an overlay
 *   under it, such as a dropdown that holds its anchor, stays open. With the
 *   focus inside the newest hint, a control there handles the key first.
 */
class HintStack {
  /** The open hints, oldest first. */
  private readonly _hints = new Map<HTMLElement, HintEntry>();

  private _syncListener(): void {
    /* c8 ignore next 3 */
    if (isServer) {
      return;
    }

    // The capture phase runs before the overlays under the hint.
    toggleEventListener(globalThis, !isEmpty(this._hints), 'keydown', this, {
      capture: true,
    });
  }

  private _dismiss(hint: HTMLElement, event: KeyboardEvent): void {
    // Also stops the default action, such as the cancel of a modal dialog.
    event.preventDefault();
    event.stopPropagation();
    this._hints.get(hint)?.dismiss();
  }

  /**
   * Adds an open hint. A hint that is already in the stack keeps its place.
   * A hint with a `source` previews that source, as a hover card does.
   */
  public add(
    hint: HTMLElement,
    dismiss: HintDismissCallback,
    source?: HintSourceCallback
  ): void {
    if (this._hints.has(hint)) {
      return;
    }

    this._hints.set(hint, { dismiss, source });
    hint.addEventListener('keydown', this);
    this._syncListener();
  }

  public remove(hint: HTMLElement): void {
    if (this._hints.delete(hint)) {
      hint.removeEventListener('keydown', this);
      this._syncListener();
    }
  }

  /**
   * Closes the other hints when the user shows `hint`, except the ones that
   * hold its `anchor`, such as a tooltip whose anchor is inside an open
   * tooltip.
   */
  public dismissOthers(hint: HTMLElement, anchor?: Element | null): void {
    // A dismiss can remove its hint, so the loop runs over a copy.
    for (const [other, { dismiss }] of Array.from(this._hints)) {
      if (other !== hint && !(anchor && containsComposed(other, anchor))) {
        dismiss();
      }
    }
  }

  /** Whether a hint with a source, other than `hint`, is open. */
  public hasOtherSourceHint(hint: HTMLElement): boolean {
    for (const [other, { source }] of this._hints) {
      if (other !== hint && source) {
        return true;
      }
    }

    return false;
  }

  /**
   * Whether `path` goes through an open hint whose source is inside `host`,
   * such as a hover card for an item of an open dropdown. A click there is not
   * an outside click for `host`.
   */
  public isInsideHintOf(path: EventTarget[], host: Element): boolean {
    for (const [hint, { source }] of this._hints) {
      const element = source?.();

      if (element && path.includes(hint) && containsComposed(host, element)) {
        return true;
      }
    }

    return false;
  }

  /** @internal */
  public handleEvent(event: KeyboardEvent): void {
    if (!isKey(event, escapeKey)) {
      return;
    }

    const newest = lastOf(Array.from(this._hints.keys()));

    if (!newest) {
      return;
    }

    if (event.currentTarget === newest) {
      // The focus is inside the newest hint, and no control there took the key.
      if (!event.defaultPrevented) {
        this._dismiss(newest, event);
      }
    } else if (!event.composedPath().includes(newest)) {
      this._dismiss(newest, event);
    }
  }
}

const hintStack = new HintStack();
export default hintStack;
