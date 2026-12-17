import { createTimer } from '#internals/timing.js';
import type IgcComboComponent from '../../components/combo/combo.js';
import { newResultsHints } from '../../components/combo/controllers/results-hint.js';
import { unresolvedValueHooks } from '../../components/combo/controllers/unresolved-hint.js';
import type { IgcComboSearchInputEventArgs } from '../../components/combo/types.js';
import type { VirtualScrollDataRequest } from '../../components/virtualization/types.js';

/** A request for one page of the results of a search. */
export interface ComboDataRequest {
  /** The search text, trimmed. It is empty for all the items. */
  searchText: string;
  /** Whether the search is case sensitive: `filteringOptions.caseSensitive` of the combo. */
  caseSensitive: boolean;
  /** The index in the results of the first item to load. */
  startIndex: number;
  /**
   * The number of items to load. It can be large after a jump, such as End.
   * The source can return fewer, for example up to the page limit of the
   * server, and the combo asks again for the rest.
   */
  count: number;
}

/** A search, without its page. */
type Search = Pick<ComboDataRequest, 'searchText' | 'caseSensitive'>;

/** One page of the results of a search. */
export interface ComboDataPage<T> {
  /** The items of the page. */
  items: T[];
  /**
   * The number of all the results, when the source knows it. The combo shows a
   * placeholder for each result to load, and no request starts after it. A
   * next page without it keeps the current total, and a next page with no
   * items ends the results.
   */
  totalCount?: number;
}

/** A remote source that searches and pages on the server. */
export interface ComboDataSource<T> {
  /** Loads one page. Pass `signal` to `fetch`, so that a newer search aborts the request. */
  load(
    request: ComboDataRequest,
    signal: AbortSignal
  ): Promise<ComboDataPage<T>>;
  /**
   * Loads the items of the selected values that the loaded pages do not hold,
   * such as the values of a saved filter. It runs when the binding starts,
   * after each load, when the list opens and when `value` gets a value without
   * an item, also from `select()`, one time per value. It needs a `valueKey`
   * on the combo. A value that leaves `value` meanwhile is not selected.
   */
  resolve?(values: unknown[], signal: AbortSignal): Promise<T[]>;
}

export interface ComboDataSourceOptions {
  /** The pause in the typing, in milliseconds, before a search loads. Default is `300`. */
  debounce?: number;
  /**
   * The smallest number of items that a request loads. A request for the
   * placeholders that the list renders after a jump, such as End, loads all
   * the items up to them. Default is `50`.
   */
  pageSize?: number;
  /**
   * Whether the first page loads when the user opens the list with no items.
   * `show()` emits no events, so call `refresh()` after it. Default is `true`.
   */
  loadOnOpen?: boolean;
  /** Gets the error of a failed request. The combo keeps its items. */
  onError?: (error: unknown) => void;
}

export interface ComboDataBinding {
  /** Loads the first page of the current search text again. The list shows it from the top. */
  refresh(): Promise<void>;
  /**
   * Removes the listeners, aborts the requests in flight, gives the combo back
   * its filtering mode, and clears its `totalItemCount` and `loading`.
   */
  dispose(): void;
}

/**
 * Binds a combo to a remote source. The binding sets `filteringOptions.mode`
 * to `remote`. It loads the first page when the list opens with no items and
 * after a pause in the typing, and appends the next page on `igcDataRequest`.
 * It sets `totalItemCount` to the total count of the source, and `loading`
 * while a search waits or a page loads. A newer search aborts the older
 * requests, and an answer for items that changed since is dropped.
 *
 * @example
 * ```ts
 * const binding = bindComboDataSource(combo, {
 *   load: async ({ searchText, caseSensitive, startIndex, count }, signal) => {
 *     const query = `q=${encodeURIComponent(searchText)}&case=${caseSensitive}&skip=${startIndex}&top=${count}`;
 *     const response = await fetch(`/api/cities?${query}`, { signal });
 *     const { items, total } = await response.json();
 *     return { items, totalCount: total };
 *   },
 * });
 * ```
 */
export function bindComboDataSource<T extends object>(
  combo: IgcComboComponent<T>,
  source: ComboDataSource<T>,
  {
    debounce = 300,
    pageSize = 50,
    loadOnOpen = true,
    onError,
  }: ComboDataSourceOptions = {}
): ComboDataBinding {
  const disposal = new AbortController();
  const search = createTimer(() => void load(0), debounce, combo);
  const { mode } = combo.filteringOptions;
  // The values asked for: in flight, or not found by the source.
  const requested = new Set<unknown>();
  const caseOf = (): boolean => combo.filteringOptions.caseSensitive ?? false;
  // The search of the latest first page, and the search of the items in `data`.
  let latest: Search = { searchText: '', caseSensitive: caseOf() };
  let loadedSearch = latest;
  // Whether the search changed while the list was closed.
  let stale = false;
  let request: AbortController | undefined;

  const busy = (): boolean => request !== undefined || search.active;
  const showBusy = (): void => {
    combo.loading = busy();
  };

  /** Aborts the request in flight, so its answer and its end do not apply. */
  const cancel = (): void => {
    request?.abort();
    request = undefined;
  };

  /** Loads a page. A newer load aborts it, so only the latest one applies. */
  async function load(startIndex: number, count = pageSize): Promise<void> {
    search.stop();
    cancel();
    const current = new AbortController();
    request = current;
    showBusy();
    // A next page continues the loaded search. A first page reads the case now,
    // so `refresh()` applies a case that the app set.
    if (!startIndex) {
      latest = { ...latest, caseSensitive: caseOf() };
    }
    const query = startIndex ? loadedSearch : latest;

    try {
      const page = await source.load(
        { ...query, startIndex, count },
        current.signal
      );

      // A next page applies only to the items that it was requested for.
      if (
        current.signal.aborted ||
        (startIndex && combo.data.length !== startIndex)
      ) {
        return;
      }

      loadedSearch = query;
      const data = startIndex ? [...combo.data, ...page.items] : page.items;

      // A first page shows from the top, also with the same first item, and a
      // next page keeps the place. The same array updates nothing, so it
      // gets no hint.
      if (data !== combo.data) {
        newResultsHints.set(combo, !startIndex);
      }

      combo.data = data;

      if (!startIndex || page.totalCount != null) {
        combo.totalItemCount = page.totalCount;
      } else if (!page.items.length) {
        // An empty next page ends the results.
        combo.totalItemCount = startIndex;
      }
    } catch (error) {
      if (!current.signal.aborted) {
        onError?.(error);
      }
      return;
    } finally {
      if (request === current) {
        request = undefined;
        showBusy();
      }
    }

    await resolveMissing();
  }

  /** Selects the items of the values that have none. */
  async function resolveMissing(): Promise<void> {
    const { valueKey } = combo;

    if (!(source.resolve && valueKey)) {
      return;
    }

    // The combo matches the selection to a new `data` in its update.
    await combo.updateComplete;
    const { selection } = combo;

    if (disposal.signal.aborted || combo.value.length === selection.length) {
      return;
    }

    const known = new Set<unknown>(selection.map((item) => item[valueKey]));
    const missing = combo.value.filter(
      (value) => !(known.has(value) || requested.has(value))
    );

    if (!missing.length) {
      return;
    }

    for (const value of missing) {
      requested.add(value);
    }

    try {
      const items = await source.resolve(missing, disposal.signal);

      if (disposal.signal.aborted) {
        return;
      }

      // A found value can be missing again later, for example after a deselection.
      for (const item of items) {
        requested.delete(item[valueKey]);
      }

      // The value can change while the source resolves.
      const current = new Set<unknown>(combo.value);
      const selected = items.filter((item) => current.has(item[valueKey]));

      // `select()` with no items selects all of them.
      if (selected.length) {
        combo.select(selected);
      }
    } catch (error) {
      for (const value of missing) {
        requested.delete(value);
      }

      if (!disposal.signal.aborted) {
        onError?.(error);
      }
    }
  }

  const handleSearchInput = ({
    detail,
  }: CustomEvent<IgcComboSearchInputEventArgs>): void => {
    const next: Search = {
      searchText: detail.searchText.trim(),
      caseSensitive: caseOf(),
    };

    // The case-sensitive icon reports the same text with a new case. An empty
    // text matches all items in any case.
    if (
      next.searchText === latest.searchText &&
      (!next.searchText || next.caseSensitive === latest.caseSensitive)
    ) {
      return;
    }

    latest = next;
    cancel();

    // A search in a closed list waits for the next opening.
    if (combo.open) {
      search.start();
    } else {
      search.stop();
      stale = true;
    }

    showBusy();
  };

  const handleDataRequest = ({
    detail,
  }: CustomEvent<VirtualScrollDataRequest>): void => {
    // A pending search replaces the items.
    if (!busy()) {
      void load(detail.startIndex, Math.max(pageSize, detail.count));
    }
  };

  const handleOpening = (): void => {
    if ((stale || (loadOnOpen && !combo.data.length)) && !busy()) {
      void load(0);
    }

    stale = false;
    void resolveMissing();
  };

  const listener = { signal: disposal.signal };
  combo.addEventListener('igcSearchInput', handleSearchInput, listener);
  combo.addEventListener('igcDataRequest', handleDataRequest, listener);
  combo.addEventListener('igcOpening', handleOpening, listener);
  if (source.resolve) {
    unresolvedValueHooks.set(combo, resolveMissing);
  }
  combo.filteringOptions = { mode: 'remote' };
  void resolveMissing();

  return {
    refresh: () => (disposal.signal.aborted ? Promise.resolve() : load(0)),
    dispose() {
      search.stop();
      cancel();
      disposal.abort();
      // A newer binding keeps its hook.
      if (unresolvedValueHooks.get(combo) === resolveMissing) {
        unresolvedValueHooks.delete(combo);
      }
      combo.filteringOptions = { mode };
      combo.totalItemCount = undefined;
      combo.loading = false;
    },
  };
}
