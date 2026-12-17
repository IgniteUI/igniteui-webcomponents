import { expect } from '@open-wc/testing';
import { type SinonSpy, spy } from 'sinon';

import { emittedEvents } from '#internals/testing/helpers.spec.js';
import { isUserChange, markUserChange } from '#internals/user-change.js';
import type { ComboValue, IgcComboChangeEventArgs } from '../types.js';
import { ComboProposals, type ComboProposalsHost } from './proposals.js';
import { ComboSelection, type ComboSelectionHost } from './selection.js';

type City = { id: number; name: string };

const cities: City[] = [
  { id: 1, name: 'Sofia' },
  { id: 2, name: 'Plovdiv' },
  { id: 3, name: 'Varna' },
];
const [sofia, plovdiv, varna] = cities;

type HostFields = Pick<
  ComboSelectionHost<City>,
  'singleSelect' | 'open' | 'selectionCommit'
>;
type Host = ComboSelectionHost<City> & ComboProposalsHost<City>;

/**
 * A combo element with its selection and proposals. The ports log their steps
 * in order. `onEvent` returns whether the app keeps an event.
 */
function setup(fields: Partial<HostFields> = {}) {
  const log: string[] = [];
  const context = {
    value: [] as ComboValue<City>[],
    onEvent: (): boolean => true,
  };

  const emitEvent = spy((type: string) => {
    log.push(type);
    return context.onEvent();
  });
  const element = Object.assign(document.createElement('div'), {
    data: cities,
    valueKey: 'id',
    displayKey: 'name',
    singleSelect: false,
    open: false,
    selectionCommit: 'immediate',
    ...fields,
    requestUpdate: () => {},
    emitEvent,
  });

  const host = element as unknown as Host;

  const selection = new ComboSelection<City>(
    host,
    {
      read: () => context.value,
      write: (values) => {
        context.value = values;
        log.push('write');
      },
    },
    () => {}
  );

  Object.defineProperties(element, {
    value: { get: () => context.value },
    pendingValue: { get: () => selection.pendingValue ?? context.value },
  });

  const proposals = new ComboProposals<City>(host, selection, {
    userWrite: (write) => {
      // As `_writeFrom('user')`.
      markUserChange(host);
      log.push('userWrite');
      return write();
    },
    clearSearch: (emit) => {
      log.push(`clearSearch(${emit})`);
    },
    showText: () => {
      log.push('showText');
    },
  });

  const events = () =>
    emittedEvents(emitEvent as SinonSpy) as [
      string,
      IgcComboChangeEventArgs<City>,
    ][];

  /** Forgets the steps and the events so far. */
  const clear = (): void => {
    log.length = 0;
    emitEvent.resetHistory();
  };

  return { host, selection, proposals, log, events, context, clear };
}

/** The list is open in the confirm mode, so changes go to the pending selection. */
function confirming() {
  return setup({ open: true, selectionCommit: 'confirm' });
}

/** Commits `values` with the list closed, then opens the list in the confirm mode. */
function committedThenOpen(...values: ComboValue<City>[]) {
  const context = setup({ selectionCommit: 'confirm' });

  context.proposals.select(values);
  context.host.open = true;
  context.clear();
  return context;
}

const userWrites = (log: string[]) =>
  log.filter((step) => step === 'userWrite').length;

describe('Combo proposals', () => {
  describe('Code intents', () => {
    it('applies each change at once, with no event and no user change', () => {
      const { host, proposals, log, events, context } = setup();

      proposals.select([1, 2]);
      expect(context.value).to.eql([1, 2]);

      proposals.deselect(1);
      expect(context.value).to.eql([2]);

      proposals.selectRecords([varna]);
      expect(context.value).to.eql([2, 3]);

      proposals.deselectRecords([plovdiv]);
      expect(context.value).to.eql([3]);

      expect(events()).to.be.empty;
      expect(userWrites(log)).to.equal(0);
      expect(isUserChange(host)).to.be.false;
    });

    it('changes the pending selection, and commits it with no event', () => {
      const { selection, proposals, events, context } = confirming();

      proposals.select(1);
      expect(context.value).to.be.empty;
      expect(selection.pendingValue).to.eql([1]);

      proposals.commit();
      expect(context.value).to.eql([1]);
      expect(events()).to.be.empty;
    });

    it('clears the search text with no igcSearchInput for a replace in single selection', () => {
      const { proposals, log } = setup({ singleSelect: true });

      proposals.select(2);

      expect(log).to.eql(['clearSearch(false)', 'write', 'showText']);
    });
  });

  describe('User intents', () => {
    it('runs each intent as a user write', () => {
      const { proposals, log, context } = setup({ singleSelect: true });

      proposals.userToggle([sofia]);
      proposals.userPick([plovdiv]);
      proposals.userClearTyped();
      proposals.userPick([varna]);
      proposals.userClear();

      expect(context.value).to.be.empty;
      expect(userWrites(log)).to.equal(5);
    });

    it('sends igcChange, then applies the change', () => {
      const { proposals, log, events, context } = setup();

      proposals.userToggle([sofia]);

      expect(events()).to.eql([
        ['igcChange', { newValue: [1], items: [sofia], type: 'selection' }],
      ]);
      // The combo shows the text only in single selection.
      expect(log).to.eql(['userWrite', 'igcChange', 'write', 'showText']);
      expect(context.value).to.eql([1]);
    });

    it('sends igcPendingChange for a change of the pending selection', () => {
      const { selection, proposals, events, context } = confirming();

      proposals.userToggle([sofia]);

      expect(events().map(([name]) => name)).to.eql(['igcPendingChange']);
      expect(context.value).to.be.empty;
      expect(selection.pendingValue).to.eql([1]);
    });

    it('commits the pending selection with one igcChange of the commit type', () => {
      const { proposals, log, events, context, clear } = confirming();

      proposals.userToggle([sofia]);
      proposals.userToggle([varna]);
      clear();

      expect(proposals.userCommit()).to.be.true;
      expect(events()).to.eql([
        [
          'igcChange',
          { newValue: [1, 3], items: [sofia, varna], type: 'commit' },
        ],
      ]);
      expect(userWrites(log)).to.equal(1);
      expect(context.value).to.eql([1, 3]);
    });

    it('commits with no event and no user write when nothing changes', () => {
      const { proposals, log } = confirming();

      expect(proposals.userCommit()).to.be.true;
      expect(log).to.be.empty;
    });

    it('does nothing for a clear while typing without a value', () => {
      const { proposals, log } = setup({ singleSelect: true });

      proposals.userClearTyped();

      expect(log).to.be.empty;
    });

    it('clears the search text after the event and before the apply of a replace', () => {
      const { proposals, log } = setup({ singleSelect: true });

      proposals.userPick([plovdiv]);

      expect(log).to.eql([
        'userWrite',
        'igcChange',
        'clearSearch(true)',
        'write',
        'showText',
      ]);
    });
  });

  describe('Cancel', () => {
    it('shows the selection again when the app cancels a change', () => {
      const { proposals, log, context, clear } = setup({ singleSelect: true });

      proposals.select(1);
      clear();
      context.onEvent = () => false;
      proposals.userPick([plovdiv]);

      expect(context.value).to.eql([1]);
      expect(log).to.eql(['userWrite', 'igcChange', 'write', 'showText']);
    });

    it('keeps the typed text when the app cancels a clear while typing', () => {
      const { proposals, log, events, context, clear } = setup({
        singleSelect: true,
      });

      proposals.select(1);
      clear();
      context.onEvent = () => false;
      proposals.userClearTyped();

      expect(events()).to.eql([
        ['igcChange', { newValue: [], items: [sofia], type: 'deselection' }],
      ]);
      expect(context.value).to.eql([1]);
      expect(log).to.eql(['userWrite', 'igcChange']);
    });

    it('keeps the pending selection when the app cancels a change of it', () => {
      const { selection, proposals, context } = confirming();

      proposals.userToggle([sofia]);
      context.onEvent = () => false;
      proposals.userToggle([varna]);

      expect(selection.pendingValue).to.eql([1]);
      expect(context.value).to.be.empty;
    });

    it('keeps the pending selection when the app cancels a commit', () => {
      const { selection, proposals, context } = confirming();

      proposals.userToggle([sofia]);
      context.onEvent = () => false;

      expect(proposals.userCommit()).to.be.false;
      expect(selection.pendingValue).to.eql([1]);
      expect(context.value).to.be.empty;
    });
  });

  describe('Clear', () => {
    it('clears the search text, then deselects with igcChange in single selection', () => {
      const { proposals, log, events, context, clear } = setup({
        singleSelect: true,
      });

      proposals.select(1);
      clear();
      proposals.userClear();

      expect(events()).to.eql([
        ['igcChange', { newValue: [], items: [sofia], type: 'deselection' }],
      ]);
      expect(log).to.eql([
        'userWrite',
        'clearSearch(true)',
        'igcChange',
        'write',
        'showText',
      ]);
      expect(context.value).to.be.empty;
    });

    it('shows the text again with no event in single selection without a value', () => {
      const { proposals, log } = setup({ singleSelect: true });

      proposals.userClear();

      expect(log).to.eql([
        'userWrite',
        'clearSearch(true)',
        'write',
        'showText',
      ]);
    });

    it('clears value and the pending selection with one igcChange in multiple selection', () => {
      const { selection, proposals, events, context, clear } =
        committedThenOpen(1, 2, 9);

      proposals.userToggle([varna]);
      clear();
      proposals.userClear();

      expect(events()).to.eql([
        [
          'igcChange',
          { newValue: [], items: [sofia, plovdiv], type: 'deselection' },
        ],
      ]);
      expect(context.value).to.be.empty;
      expect(selection.pendingValue).to.be.empty;
    });

    it('keeps value and the pending selection when the app cancels a clear in multiple selection', () => {
      const { selection, proposals, context } = committedThenOpen(1, 2);

      proposals.userToggle([varna]);
      context.onEvent = () => false;
      proposals.userClear();

      expect(context.value).to.eql([1, 2]);
      expect(selection.pendingValue).to.eql([1, 2, 3]);
    });
  });

  describe('User change', () => {
    it('keeps the user change while the list shows the new value', () => {
      const { host, selection, proposals } = setup();

      proposals.userToggle([sofia]);
      expect(isUserChange(host)).to.be.true;

      selection.assign([3]);
      expect(isUserChange(host)).to.be.false;
    });

    it('keeps the user change of a change of the pending selection', () => {
      const { host, proposals, context } = confirming();

      proposals.userToggle([sofia]);

      expect(context.value).to.be.empty;
      expect(isUserChange(host)).to.be.true;
    });

    it('ends the user change when a canceling handler sets a value', () => {
      const { host, selection, proposals, context } = setup();

      context.onEvent = () => {
        selection.assign([3]);
        return false;
      };
      proposals.userToggle([sofia]);

      expect(context.value).to.eql([3]);
      expect(isUserChange(host)).to.be.false;
    });

    it('ends the user change when the app cancels a clear', () => {
      const { host, proposals, context } = committedThenOpen(1);

      context.onEvent = () => false;
      proposals.userClear();

      expect(isUserChange(host)).to.be.false;
    });
  });
});
