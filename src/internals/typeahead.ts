import { isKey, spaceBar } from './controllers/keys.js';
import { normalizedTextContent } from './utils/dom.js';

/** The pause, in milliseconds, after which the next key starts a new search. */
const SEARCH_TIMEOUT = 500;

/** One printable character: a single code point. */
const PRINTABLE = /^.$/u;

type TypeaheadOptions<T extends Element> = {
  /** The items to search, in order. */
  items: () => readonly T[];
  /**
   * The text that the search term must start with. Defaults to the text
   * content of the item, trimmed, with whitespace collapsed.
   */
  text?: (item: T) => string;
  /**
   * Whether a Space can start a search. With `false`, it only extends one, so
   * the host can use Space to activate. Default `true`.
   */
  spaceStartsSearch?: boolean;
};

function defaultText(item: Element): string {
  return normalizedTextContent([item]);
}

/**
 * The index where a search from `current` starts: after it for a repeated
 * letter, else at it. A `current` outside the items, such as a disabled
 * option, starts at the next item in document order.
 */
function searchStart<T extends Element>(
  items: readonly T[],
  current: T | null | undefined,
  repeated: boolean
): number {
  if (!current) {
    return 0;
  }

  const index = items.indexOf(current);

  if (index >= 0) {
    return repeated ? index + 1 : index;
  }

  // A detached `current` has no place in the document order.
  const next = current.isConnected
    ? items.findIndex(
        (item) =>
          current.compareDocumentPosition(item) &
          Node.DOCUMENT_POSITION_FOLLOWING
      )
    : -1;

  return Math.max(next, 0);
}

/**
 * Finds an item from the first letters of its text, as the user types them.
 * Check a key with {@link Typeahead.accepts}, then move to the result of
 * {@link Typeahead.search}.
 */
class Typeahead<T extends Element> {
  private readonly _options: TypeaheadOptions<T>;
  private _term = '';
  private _lastKeyTime = 0;

  /** Whether a search runs: its last key came before the pause ended. */
  private get _running(): boolean {
    return (
      this._term !== '' && Date.now() - this._lastKeyTime <= SEARCH_TIMEOUT
    );
  }

  constructor(options: TypeaheadOptions<T>) {
    this._options = options;
  }

  private _text(item: T): string {
    return (this._options.text ?? defaultText)(item).toLocaleLowerCase();
  }

  /** Whether `event` is a key of a search. */
  public accepts(event: KeyboardEvent): boolean {
    if (
      event.ctrlKey ||
      event.metaKey ||
      event.altKey ||
      !PRINTABLE.test(event.key)
    ) {
      return false;
    }

    return (
      !isKey(event, spaceBar) ||
      this._options.spaceStartsSearch !== false ||
      this._running
    );
  }

  /**
   * Adds `key` to the search term and returns the item that it finds. The
   * search starts at `current` and wraps, and a repeated letter moves to the
   * next item with it. Without `current`, it starts at the first item.
   */
  public search(key: string, current?: T | null): T | undefined {
    if (!this._running) {
      this._term = '';
    }

    this._lastKeyTime = Date.now();
    this._term += key.toLocaleLowerCase();

    const items = this._options.items();
    const letters = Array.from(this._term);
    const repeated = letters.every((letter) => letter === letters[0]);
    const term = repeated ? letters[0] : this._term;
    const start = searchStart(items, current, repeated);

    for (let offset = 0; offset < items.length; offset++) {
      const item = items[(start + offset) % items.length];

      if (this._text(item).startsWith(term)) {
        return item;
      }
    }

    return undefined;
  }
}

/** Creates a {@link Typeahead} search over the items of a host. */
export function createTypeahead<T extends Element>(
  options: TypeaheadOptions<T>
): Typeahead<T> {
  return new Typeahead(options);
}

export type { Typeahead, TypeaheadOptions };
