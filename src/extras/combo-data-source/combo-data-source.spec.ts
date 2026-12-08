import {
  elementUpdated,
  expect,
  fixture,
  html,
  nextFrame,
  waitUntil,
} from '@open-wc/testing';
import { type SinonFakeTimers, spy, useFakeTimers } from 'sinon';
import { defineComponents } from '#internals/definitions/defineComponents.js';
import {
  frameFixture,
  suppressResizeObserverLoopError,
} from '#internals/testing/helpers.spec.js';
import {
  simulateClick,
  simulateInput,
} from '#internals/testing/simulate.spec.js';
import IgcComboComponent from '../../components/combo/combo.js';
import { newResultsHints } from '../../components/combo/controllers/results-hint.js';
import type IgcInputComponent from '../../components/input/input.js';
import type IgcVirtualScrollComponent from '../../components/virtualization/virtualization.js';
import {
  bindComboDataSource,
  type ComboDataBinding,
  type ComboDataPage,
  type ComboDataRequest,
  type ComboDataSource,
  type ComboDataSourceOptions,
} from './combo-data-source.js';

type Place = { id: string; name: string };

const PLACES: Place[] = [
  ['AMS', 'Amsterdam'],
  ['ATH', 'Athens'],
  ['BAR', 'Barcelona'],
  ['BEL', 'Belgrade'],
  ['BRA', 'Bratislava'],
  ['BRU', 'Brussels'],
  ['BUC', 'Bucharest'],
  ['BUD', 'Budapest'],
  ['CPH', 'Copenhagen'],
  ['DUB', 'Dublin'],
  ['BER', 'Berlin'],
  ['BRN', 'Bern'],
  ['BGO', 'Bergen'],
  ['ALB', 'Alberobello'],
  ['HEL', 'Helsinki'],
  ['LIS', 'Lisbon'],
  ['LON', 'London'],
  ['MAD', 'Madrid'],
  ['OSL', 'Oslo'],
  ['PAR', 'Paris'],
  ['PRG', 'Prague'],
  ['RIG', 'Riga'],
  ['ROM', 'Rome'],
  ['SOF', 'Sofia'],
].map(([id, name]) => ({ id, name }));

/** The results of a search, as new objects, as parsed JSON gives them. */
function page({
  searchText,
  caseSensitive,
  startIndex,
  count,
}: ComboDataRequest): ComboDataPage<Place> {
  const fold = (text: string) => (caseSensitive ? text : text.toLowerCase());
  const results = PLACES.filter(({ name }) =>
    fold(name).includes(fold(searchText))
  );

  return {
    items: results
      .slice(startIndex, startIndex + count)
      .map((place) => ({ ...place })),
    totalCount: results.length,
  };
}

type PendingRequest = {
  request: ComboDataRequest;
  signal: AbortSignal;
  answer: () => void;
  fail: (error: unknown) => void;
};

describe('Combo data source binding', () => {
  let combo: IgcComboComponent<Place>;
  let input: IgcInputComponent;
  let searchNative: HTMLInputElement;
  let requests: PendingRequest[];
  let source: ComboDataSource<Place>;
  let binding: ComboDataBinding;

  /** Lets an answer reach the combo, and the combo render it. */
  async function flush(): Promise<void> {
    await Promise.resolve();
    await elementUpdated(combo);
    await elementUpdated(combo);
  }

  /** Waits for the list to render, so that it can request the next page. */
  async function settle(): Promise<void> {
    await flush();
    await nextFrame();
    await (
      combo.renderRoot.querySelector(
        'igc-virtual-scroll'
      ) as IgcVirtualScrollComponent
    ).layoutComplete;
    await nextFrame();
  }

  async function answer(index: number): Promise<void> {
    requests[index].answer();
    await settle();
  }

  async function open(): Promise<void> {
    simulateClick(input);
    await elementUpdated(combo);
  }

  const bind = (options?: ComboDataSourceOptions) =>
    (binding = bindComboDataSource(combo, source, {
      pageSize: 10,
      ...options,
    }));

  const ids = (items: Place[]) => items.map(({ id }) => id);

  /** The places of `values`, as a `resolve` loads them. */
  const placesOf = (values: unknown[]) =>
    PLACES.filter(({ id }) => values.includes(id));

  before(() => {
    defineComponents(IgcComboComponent);
    suppressResizeObserverLoopError();
  });

  beforeEach(async () => {
    combo = await fixture<IgcComboComponent<Place>>(
      html`<igc-combo value-key="id" display-key="name"></igc-combo>`
    );
    input = combo.renderRoot.querySelector('igc-input#target')!;
    searchNative = combo.renderRoot
      .querySelector<IgcInputComponent>('[part="search-input"]')!
      .renderRoot.querySelector('input')!;

    requests = [];
    source = {
      load: (request, signal) =>
        new Promise((resolve, reject) => {
          requests.push({
            request,
            signal,
            answer: () => resolve(page(request)),
            fail: reject,
          });
        }),
    };
  });

  afterEach(() => {
    binding?.dispose();
  });

  it('sets the remote mode and loads the first page on open', async () => {
    bind();
    expect(combo.filteringOptions.mode).to.equal('remote');

    await open();

    expect(requests.map(({ request }) => request)).to.eql([
      { searchText: '', caseSensitive: false, startIndex: 0, count: 10 },
    ]);

    await answer(0);

    expect(ids(combo.data)).to.eql(ids(PLACES.slice(0, 10)));
  });

  it('appends the next pages near the end and stops at the total count', async () => {
    const list =
      combo.renderRoot.querySelector<IgcVirtualScrollComponent>(
        'igc-virtual-scroll'
      )!;

    bind();
    await open();
    await answer(0);
    await answer(1);
    list.scrollToIndex(PLACES.length - 1);
    await settle();

    // The second request loads all the placeholders that the list renders.
    expect(
      requests.map(({ request }) => [request.startIndex, request.count])
    ).to.eql([
      [0, 10],
      [10, 14],
    ]);
    expect(ids(combo.data)).to.eql(ids(PLACES));
  });

  it('sets `totalItemCount` and `loading`, and clears them on dispose', async () => {
    bind({ pageSize: 30 });
    await open();

    expect(combo.loading).to.be.true;

    await answer(0);

    expect(combo.loading).to.be.false;
    expect(combo.totalItemCount).to.equal(PLACES.length);

    void binding.refresh();
    expect(combo.loading).to.be.true;

    binding.dispose();

    expect(combo.loading).to.be.false;
    expect(combo.totalItemCount).to.be.undefined;
  });

  it('keeps the total of the first page for a next page without one', async () => {
    source.load = async (request) => ({
      items: page(request).items,
      totalCount: request.startIndex ? undefined : PLACES.length,
    });
    bind();
    await open();
    await waitUntil(() => combo.data.length === PLACES.length);

    expect(combo.totalItemCount).to.equal(PLACES.length);
  });

  it('pages without a total and ends the results on an empty page', async () => {
    const load = source.load;
    source.load = (request, signal) =>
      load(request, signal).then(({ items }) => ({ items }));

    bind();
    await open();
    await answer(0);
    await answer(1);
    await answer(2);

    expect(
      requests.map(({ request }) => [request.startIndex, request.count])
    ).to.eql([
      [0, 10],
      [10, 20],
      [24, 20],
    ]);
    expect(combo.totalItemCount).to.equal(PLACES.length);
  });

  it('loads at least `pageSize` items', async () => {
    bind({ pageSize: 30 });
    await open();
    await answer(0);

    combo.dispatchEvent(
      new CustomEvent('igcDataRequest', {
        detail: { startIndex: PLACES.length, count: 5 },
      })
    );

    expect(requests.at(-1)!.request.count).to.equal(30);
  });

  it('keeps `loading` when an aborted request ends after a newer one starts', async () => {
    bind();
    await open();
    void binding.refresh();

    requests[0].answer();
    await flush();

    expect(requests[0].signal.aborted).to.be.true;
    expect(combo.loading).to.be.true;
  });

  it('does not load on open with `loadOnOpen: false`', async () => {
    bind({ loadOnOpen: false });
    await open();

    expect(requests).to.be.empty;
  });

  it('runs a search that is pending in a window that goes away', async () => {
    const home = combo.parentElement!;
    const iframe = await frameFixture();

    bind({ debounce: 20 });
    iframe.contentDocument!.body.append(combo);
    await open();
    simulateInput(searchNative, { value: 'ber' });
    // The window loses the focus, as on a click in the opener. The blur clears
    // the search there, and the move home does not search again.
    searchNative.blur();
    expect(combo.loading).to.be.true;

    home.append(combo);
    iframe.remove();
    await waitUntil(() => requests.length === 2, 'the search does not load');

    expect(requests[1].request).to.eql({
      searchText: '',
      caseSensitive: false,
      startIndex: 0,
      count: 10,
    });
  });

  it('keeps a pending search when the app moves the combo home in the pagehide of its window', async () => {
    const home = combo.parentElement!;
    const iframe = await frameFixture();
    const view = iframe.contentWindow!;

    bind({ debounce: 20 });
    view.document.body.append(combo);
    await open();
    requests[0].answer();
    await flush();
    simulateInput(searchNative, { value: 'ber' });
    // Without the focus, the move does not clear the search and start it again.
    searchNative.blur();
    view.addEventListener('pagehide', () => home.append(combo));
    iframe.remove();
    await waitUntil(() => requests.length === 2, 'the search does not load');

    expect(requests[1].request).to.eql({
      searchText: '',
      caseSensitive: false,
      startIndex: 0,
      count: 10,
    });
  });

  describe('Search', () => {
    let clock: SinonFakeTimers;

    beforeEach(() => {
      clock = useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    });

    afterEach(() => {
      clock.restore();
    });

    it('waits for a pause in the typing and aborts the request in flight', async () => {
      bind({ debounce: 300 });
      await open();

      simulateInput(searchNative, { value: 'b' });
      simulateInput(searchNative, { value: 'be' });
      simulateInput(searchNative, { value: 'ber ' });

      expect(requests[0].signal.aborted).to.be.true;

      clock.tick(299);
      expect(requests).lengthOf(1);

      clock.tick(1);
      expect(requests[1].request).to.eql({
        searchText: 'ber',
        caseSensitive: false,
        startIndex: 0,
        count: 10,
      });

      requests[1].answer();
      requests[0].answer();
      await flush();

      expect(ids(combo.data)).to.eql(['BER', 'BRN', 'BGO', 'ALB']);
    });

    it('keeps the selection across searches', async () => {
      bind({ debounce: 0 });
      await open();
      requests[0].answer();
      await flush();

      combo.select(['AMS', 'ATH']);
      simulateInput(searchNative, { value: 'ber' });
      clock.tick(0);
      requests.at(-1)!.answer();
      await flush();

      expect(ids(combo.data)).to.eql(['BER', 'BRN', 'BGO', 'ALB']);
      expect(combo.value).to.eql(['AMS', 'ATH']);
      expect(ids(combo.selection)).to.eql(['AMS', 'ATH']);
    });

    it('reports a failed request and keeps the items', async () => {
      const onError = spy();
      const error = new Error('The server is down.');

      bind({ debounce: 0, onError });
      await open();
      requests[0].answer();
      await flush();

      simulateInput(searchNative, { value: 'ber' });
      clock.tick(0);
      requests.at(-1)!.fail(error);
      await flush();

      expect(onError).calledOnceWith(error);
      expect(ids(combo.data)).to.eql(ids(PLACES.slice(0, 10)));
    });

    it('shows `loading` while a search waits and loads', async () => {
      bind({ debounce: 300, pageSize: 30 });
      await open();
      requests[0].answer();
      await flush();

      expect(combo.loading).to.be.false;

      simulateInput(searchNative, { value: 'ber' });
      expect(combo.loading).to.be.true;

      clock.tick(300);
      requests.at(-1)!.answer();
      await flush();

      expect(combo.loading).to.be.false;
    });

    it('does not load again for the same trimmed text', async () => {
      bind({ debounce: 0 });
      await open();

      simulateInput(searchNative, { value: 'ber' });
      clock.tick(0);
      simulateInput(searchNative, { value: 'ber ' });
      clock.tick(0);

      expect(requests.map(({ request }) => request.searchText)).to.eql([
        '',
        'ber',
      ]);
    });

    it('continues the loaded search after a failed search', async () => {
      bind({ debounce: 0, onError: () => {} });
      await open();
      requests[0].answer();
      await flush();

      simulateInput(searchNative, { value: 'ber' });
      clock.tick(0);
      requests.at(-1)!.fail(new Error('The server is down.'));
      await flush();

      combo.dispatchEvent(
        new CustomEvent('igcDataRequest', {
          detail: { startIndex: 10, count: 20 },
        })
      );

      expect(requests.at(-1)!.request).to.eql({
        searchText: '',
        caseSensitive: false,
        startIndex: 10,
        count: 20,
      });
    });

    it('loads the first page again when the case-sensitive icon changes the case', async () => {
      combo.caseSensitiveIcon = true;
      bind({ debounce: 0 });
      await open();
      requests[0].answer();
      await flush();

      simulateInput(searchNative, { value: 'b' });
      clock.tick(0);
      requests.at(-1)!.answer();
      await flush();

      simulateClick(combo.renderRoot.querySelector('[part~="case-icon"]')!);
      clock.tick(0);

      expect(requests.at(-1)!.request).to.eql({
        searchText: 'b',
        caseSensitive: true,
        startIndex: 0,
        count: 10,
      });

      requests.at(-1)!.answer();
      await flush();

      expect(ids(combo.data)).to.eql(['DUB', 'ALB', 'LIS']);
    });

    it('pages with the case of the loaded search, and reads the case again on refresh', async () => {
      combo.filteringOptions = { caseSensitive: true };
      bind({ debounce: 0 });
      await open();
      requests[0].answer();
      await flush();

      combo.filteringOptions = { caseSensitive: false };
      combo.dispatchEvent(
        new CustomEvent('igcDataRequest', {
          detail: { startIndex: 10, count: 20 },
        })
      );

      expect(requests.at(-1)!.request.caseSensitive).to.be.true;

      const refresh = binding.refresh();

      expect(requests.at(-1)!.request.caseSensitive).to.be.false;

      requests.at(-1)!.answer();
      await refresh;
    });

    describe('after a load with a case that the app set', () => {
      let icon: HTMLElement;

      beforeEach(async () => {
        combo.caseSensitiveIcon = true;
        bind({ debounce: 0 });
        await open();
        requests[0].answer();
        await flush();
        icon = combo.renderRoot.querySelector('[part~="case-icon"]')!;
      });

      it('loads again when the icon gives back the case of refresh()', async () => {
        simulateInput(searchNative, { value: 'b' });
        clock.tick(0);
        requests.at(-1)!.answer();
        await flush();

        combo.filteringOptions = { caseSensitive: true };
        const refresh = binding.refresh();

        expect(requests.at(-1)!.request.caseSensitive).to.be.true;

        requests.at(-1)!.answer();
        await refresh;
        const before = requests.length;

        simulateClick(icon);
        clock.tick(0);

        expect(requests).lengthOf(before + 1);
        expect(requests.at(-1)!.request).to.include({
          searchText: 'b',
          caseSensitive: false,
        });
      });

      it('loads again when the icon gives back the case of a debounced load', async () => {
        simulateInput(searchNative, { value: 'b' });
        combo.filteringOptions = { caseSensitive: true };
        clock.tick(0);

        expect(requests.at(-1)!.request.caseSensitive).to.be.true;

        simulateClick(icon);
        clock.tick(0);

        expect(requests.at(-1)!.request).to.include({
          searchText: 'b',
          caseSensitive: false,
        });
      });

      it('does not load again for a case change of a whitespace text', async () => {
        const before = requests.length;

        simulateInput(searchNative, { value: '  ' });
        simulateClick(icon);
        clock.tick(0);

        expect(requests).lengthOf(before);
      });
    });

    it('loads a search of a closed list on the next opening', async () => {
      bind({ debounce: 0 });
      await open();
      requests[0].answer();
      await flush();
      await combo.hide();

      combo.dispatchEvent(
        new CustomEvent('igcSearchInput', { detail: { searchText: 'ber' } })
      );
      clock.tick(0);
      const before = requests.length;

      await open();

      expect(requests).lengthOf(before + 1);
      expect(requests.at(-1)!.request.searchText).to.equal('ber');
    });
  });

  it('selects the items of preset values one time', async () => {
    const resolve = spy(async (values: unknown[]) =>
      placesOf(values).map((place) => ({ ...place }))
    );

    combo.value = ['OSL', 'AMS'];
    source.resolve = resolve;
    bind();
    // The text follows the order of `value`, not of the answer.
    await waitUntil(() => input.value === 'Oslo, Amsterdam');

    expect(resolve).calledOnce;
    expect(resolve.firstCall.args[0]).to.eql(['OSL', 'AMS']);
    expect(combo.value).to.have.members(['OSL', 'AMS']);

    await open();
    await answer(0);

    expect(resolve).calledOnce;
    expect(combo.value).to.have.members(['OSL', 'AMS']);
  });

  it('selects the items of values set later when the list opens', async () => {
    source.resolve = async (values) => placesOf(values);
    bind();
    await open();
    await answer(0);
    await combo.hide();

    combo.value = ['OSL'];
    await open();
    await waitUntil(() => input.value === 'Oslo');

    expect(ids(combo.selection)).to.eql(['OSL']);
  });

  it('selects the items of keys from select() and value at once (issue 2672)', async () => {
    const resolve = spy(async (values: unknown[]) => placesOf(values));

    source.resolve = resolve;
    bind();

    combo.select('OSL');
    await waitUntil(() => input.value === 'Oslo');

    combo.value = ['OSL', 'AMS'];
    await waitUntil(() => input.value === 'Oslo, Amsterdam');

    expect(resolve.args.map(([values]) => values)).to.eql([['OSL'], ['AMS']]);
    expect(combo.open).to.be.false;
    expect(requests).to.be.empty;
  });

  it('selects the item of a key from select() in single selection', async () => {
    source.resolve = async (values) => placesOf(values);
    combo.singleSelect = true;
    combo.value = ['AMS'];
    bind();
    await waitUntil(() => input.value === 'Amsterdam');

    combo.select('OSL');
    await waitUntil(() => input.value === 'Oslo');

    expect(combo.value).to.eql(['OSL']);
    expect(ids(combo.selection)).to.eql(['OSL']);
  });

  it('resolves a value again for a new binding after a dispose', async () => {
    const resolve = spy(async () => []);

    source.resolve = resolve;
    bind();
    combo.value = ['OSL'];
    await waitUntil(() => resolve.calledOnce);

    binding.dispose();
    combo.value = [];
    bind();
    // The start of the binding sees no values, so only the hook can call resolve.
    await flush();
    combo.value = ['OSL'];
    await waitUntil(() => resolve.calledTwice);

    expect(resolve.secondCall).calledWith(['OSL']);
  });

  it('stops the resolves of new values on dispose, and keeps the ones of a newer binding', async () => {
    const resolve = spy(async () => []);

    source.resolve = resolve;
    bind().dispose();
    combo.value = ['OSL'];
    await flush();

    expect(resolve).not.called;

    // Each binding starts with no values, so only the hook can call resolve.
    combo.value = [];
    const older = bindComboDataSource(combo, source);
    bind();
    older.dispose();
    combo.value = ['AMS'];
    await waitUntil(() => resolve.called);

    expect(resolve).calledOnceWith(['AMS']);
  });

  it('loads the first page again on refresh', async () => {
    bind();
    await open();
    await answer(0);

    const refresh = binding.refresh();

    expect(requests.at(-1)!.request).to.eql({
      searchText: '',
      caseSensitive: false,
      startIndex: 0,
      count: 10,
    });

    requests.at(-1)!.answer();
    await refresh;

    expect(ids(combo.data)).to.eql(ids(PLACES.slice(0, 10)));
  });

  it('shows the results of refresh from the top, also with the same first item', async () => {
    const list =
      combo.renderRoot.querySelector<IgcVirtualScrollComponent>(
        'igc-virtual-scroll'
      )!;

    bind({ pageSize: 30 });
    await open();
    await answer(0);
    list.scrollToIndex(PLACES.length - 1);
    await settle();

    expect(list.scrollTop).to.be.greaterThan(0);

    const refresh = binding.refresh();
    requests.at(-1)!.answer();
    await refresh;
    await settle();

    expect(ids(combo.data)).to.eql(ids(PLACES));
    expect(list.scrollTop).to.equal(0);
  });

  it('does not select all the items when resolve finds none', async () => {
    const resolve = spy(async () => []);

    source.resolve = resolve;
    bind();
    await open();
    await answer(0);
    await combo.hide();

    combo.value = ['XXX'];
    await open();
    await waitUntil(() => resolve.called);
    await flush();

    expect(combo.selection).to.be.empty;
  });

  describe('with a resolve that waits for the test', () => {
    let answers: (() => void)[];

    beforeEach(() => {
      answers = [];
      source.resolve = (values) =>
        new Promise((resolve) => {
          answers.push(() => resolve(placesOf(values)));
        });
    });

    it('selects only the resolved values that the combo still holds', async () => {
      combo.value = ['OSL', 'AMS'];
      bind();
      await waitUntil(() => answers.length);

      combo.value = ['AMS'];
      answers[0]();
      await flush();

      expect(combo.value).to.eql(['AMS']);
      expect(ids(combo.selection)).to.eql(['AMS']);
    });

    it('selects the resolved values in the open list of confirm mode', async () => {
      combo.selectionCommit = 'confirm';
      combo.value = ['OSL'];
      bind();
      await waitUntil(() => answers.length);

      await open();
      answers[0]();
      await flush();

      expect(input.value).to.equal('Oslo');

      combo.commitSelection();

      expect(combo.value).to.eql(['OSL']);
    });

    it('selects a resolved value after a click of the user', async () => {
      combo.value = ['OSL'];
      bind();
      await waitUntil(() => answers.length);

      await open();
      await answer(0);
      simulateClick(
        combo.renderRoot.querySelector<HTMLElement>('[part~="item"]')!
      );
      await flush();

      answers[0]();
      await flush();

      expect(combo.value).to.have.members(['OSL', 'AMS']);
      expect(input.value).to.include('Oslo');
    });

    it('ignores a resolve that answers after dispose', async () => {
      combo.value = ['OSL'];
      bind();
      await waitUntil(() => answers.length);

      binding.dispose();
      answers[0]();
      await flush();

      expect(combo.value).to.eql(['OSL']);
      expect(combo.selection).to.be.empty;
    });

    it('selects the answers of two resolves in flight', async () => {
      combo.value = ['OSL'];
      bind();
      await waitUntil(() => answers.length);

      combo.value = ['OSL', 'SOF'];
      await open();
      await waitUntil(() => answers.length === 2);

      answers[0]();
      await flush();
      answers[1]();
      await flush();

      expect(combo.value).to.have.members(['OSL', 'SOF']);
    });
  });

  it('calls resolve again after a failure', async () => {
    const onError = spy();
    let fails = true;

    source.resolve = async (values) => {
      if (fails) {
        fails = false;
        throw new Error('The server is down.');
      }
      return placesOf(values);
    };

    combo.value = ['OSL'];
    bind({ onError });
    await waitUntil(() => onError.called);

    await open();
    await waitUntil(() => input.value === 'Oslo');

    expect(ids(combo.selection)).to.eql(['OSL']);
  });

  it('leaves no hint when the source gives back the same array', async () => {
    const places = PLACES.slice(0, 5);
    source = { load: async () => ({ items: places, totalCount: 5 }) };
    bind();
    await open();
    await settle();

    await binding.refresh();
    await settle();

    expect(combo.data).to.equal(places);
    expect(newResultsHints.has(combo)).to.be.false;
  });

  it('gives the mode back and ignores refresh after dispose', async () => {
    bind();
    binding.dispose();
    await binding.refresh();

    expect(combo.filteringOptions.mode).to.be.undefined;
    expect(requests).to.be.empty;
  });

  it('removes its listeners and aborts the request in flight on dispose', async () => {
    bind();
    await open();

    binding.dispose();
    expect(requests[0].signal.aborted).to.be.true;

    await combo.hide();
    await open();
    simulateInput(searchNative, { value: 'ber' });
    await nextFrame();

    expect(requests).lengthOf(1);
  });
});
