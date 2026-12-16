import { expect } from '@open-wc/testing';
import { createRecordingPicker } from '#internals/testing/commit-session.spec.js';
import type { CommitPolicy } from './commit-session.js';

type Value = number | { start: number; end: number };

function createSession(policy: CommitPolicy, initial: Value | null = 1) {
  return createRecordingPicker<Value>(policy, initial);
}

describe('Commit session', () => {
  describe('at-once', () => {
    it('writes and reports each pick', () => {
      const { picker, session } = createSession('at-once');

      session.pick(2);
      session.pick(2);

      expect(picker.value).to.equal(2);
      expect(picker.reports).to.eql([2, 2]);
    });

    it('ignores Cancel and Done', () => {
      const { picker, session } = createSession('at-once');
      session.pick(2);

      session.cancel();
      session.confirm();

      expect(picker.value).to.equal(2);
      expect(picker.reports).to.eql([2]);
    });

    it('reports an editor commit only when it changes the reported value', () => {
      const { picker, session } = createSession('at-once');

      session.commitEdit(1);
      session.commitEdit(3);
      session.commitEdit(3);

      expect(picker.reports).to.eql([3]);
    });

    it('reports a clear on blur, one time, also after Cancel and Done', () => {
      const { picker, session } = createSession('at-once');

      session.clear();
      session.cancel();
      session.confirm();
      expect(picker.value).to.be.null;
      expect(picker.reports).to.eql([]);

      session.blur();
      session.blur();
      expect(picker.reports).to.eql([null]);
    });

    it('reports a clear through the editor commit, and not again on blur', () => {
      const { picker, session } = createSession('at-once');

      session.clear();
      session.commitEdit(null);
      session.blur();

      expect(picker.reports).to.eql([null]);
    });
  });

  describe('on-confirm', () => {
    it('keeps picks as a draft until Done', () => {
      const { picker, session } = createSession('on-confirm');

      session.pick(2);
      expect(picker.value).to.equal(2);
      expect(picker.reports).to.eql([]);

      session.confirm();
      session.confirm();
      expect(picker.reports).to.eql([2]);
    });

    it('reports nothing on Done without a change', () => {
      const { picker, session } = createSession('on-confirm');

      session.pick(2);
      session.pick(1);
      session.confirm();

      expect(picker.reports).to.eql([]);
    });

    it('restores the value from before the draft on Cancel', () => {
      const { picker, session } = createSession('on-confirm');

      session.pick(2);
      session.pick(3);
      session.cancel();

      expect(picker.value).to.equal(1);
      expect(picker.reports).to.eql([]);
    });

    it('keeps the value of Done on a later Cancel', () => {
      const { picker, session } = createSession('on-confirm');

      session.pick(2);
      session.confirm();
      session.cancel();
      session.blur();

      expect(picker.value).to.equal(2);
      expect(picker.reports).to.eql([2]);
    });

    it('never reports a draft on blur', () => {
      const { picker, session } = createSession('on-confirm');

      session.pick(2);
      session.blur();
      expect(picker.reports).to.eql([]);

      session.confirm();
      expect(picker.reports).to.eql([2]);
    });

    it('ends the draft on a value set from code', () => {
      const { picker, session, setFromCode } = createSession('on-confirm');
      session.pick(2);

      setFromCode(3);
      session.confirm();
      session.cancel();

      expect(picker.value).to.equal(3);
      expect(picker.reports).to.eql([]);
    });

    for (const close of ['cancel', 'confirm'] as const) {
      it(`reports a clear one time after ${close}`, () => {
        const { picker, session } = createSession('on-confirm');

        session.clear();
        session[close]();
        session.blur();

        expect(picker.value).to.be.null;
        expect(picker.reports).to.eql([null]);
      });
    }
  });

  it('ends a draft on a pick under at-once', () => {
    const { picker, session } = createSession('on-confirm');
    session.pick(2);

    picker.policy = 'at-once';
    session.pick(3);
    session.cancel();
    session.blur();

    expect(picker.value).to.equal(3);
    expect(picker.reports).to.eql([3]);
  });

  it('reads the policy at each action', () => {
    const { picker, session } = createSession('on-confirm');

    session.pick(2);
    expect(picker.reports).to.eql([]);

    picker.policy = 'at-once';
    session.pick(3);
    expect(picker.reports).to.eql([3]);
  });

  it('compares values by content', () => {
    const { picker, session } = createSession('on-confirm', {
      start: 1,
      end: 2,
    });

    session.pick({ start: 1, end: 2 });
    session.confirm();

    expect(picker.reports).to.eql([]);
  });

  describe('Range key', () => {
    it('reports the key of a pick before the value (at-once)', () => {
      const { picker, session } = createSession('at-once');

      session.pick(2, 'a');

      expect(session.key).to.equal('a');
      expect(session.reported).to.eql({ value: 2, key: 'a' });
      expect(picker.log).to.eql([{ key: 'a' }, { value: 2 }]);
    });

    it('reports a key change alone when the value stays (on-confirm)', () => {
      const { picker, session, setFromCode } = createSession('on-confirm');
      setFromCode(1, 'a');

      session.pick(1, 'b');
      expect(picker.log).to.eql([]);

      session.confirm();

      expect(picker.log).to.eql([{ key: 'b' }]);
      expect(picker.reports).to.eql([]);
    });

    it('restores the key of the revert point on Cancel, also with the same value', () => {
      const { picker, session, setFromCode } = createSession('on-confirm');
      setFromCode(1, 'a');

      session.pick(2, 'b');
      session.pick(1, 'c');
      session.cancel();

      expect(picker.value).to.equal(1);
      expect(session.key).to.equal('a');
      expect(picker.log).to.eql([]);
    });

    it('keeps the key for the same value without a key', () => {
      const { session } = createSession('at-once');
      session.pick(2, 'a');

      session.commitEdit(2);

      expect(session.key).to.equal('a');
    });

    it('clears the key for another value without a key, and reports it before the value', () => {
      const { picker, session } = createSession('at-once');
      session.pick(2, 'a');

      session.commitEdit(3);

      expect(session.key).to.be.null;
      expect(picker.log).to.eql([
        { key: 'a' },
        { value: 2 },
        { key: null },
        { value: 3 },
      ]);
    });

    it('brings back the reported key for the reported value', () => {
      const { picker, session, setFromCode } = createSession('on-confirm');
      setFromCode(1, 'a');

      session.clear();
      expect(session.key).to.be.null;

      session.pick(1);
      expect(session.key).to.equal('a');

      session.confirm();
      session.blur();
      expect(picker.log).to.eql([]);
    });

    it('commits the value and the key of a set from code without a report', () => {
      const { picker, session, setFromCode } = createSession('on-confirm');
      session.pick(2, 'a');

      setFromCode(2, 'b');
      session.cancel();
      session.confirm();
      session.blur();

      expect(picker.value).to.equal(2);
      expect(session.key).to.equal('b');
      expect(session.reported).to.eql({ value: 2, key: 'b' });
      expect(picker.log).to.eql([]);
    });

    it('clears the key with a set from code of another value', () => {
      const { picker, session, setFromCode } = createSession('at-once');
      setFromCode(1, 'a');

      setFromCode(2);
      session.blur();

      expect(session.key).to.be.null;
      expect(picker.log).to.eql([]);
    });

    it('ends a draft with its value for a key from code without a value', () => {
      const { picker, session, setFromCode } = createSession('on-confirm');
      setFromCode(1, 'a');
      session.pick(2, 'b');

      session.setKeyFromCode(null);
      session.cancel();
      session.confirm();

      expect(picker.value).to.equal(2);
      expect(session.key).to.be.null;
      expect(session.reported).to.eql({ value: 2, key: null });
      expect(picker.log).to.eql([]);
    });

    it('commits only the key from code without a value and without a draft', () => {
      const { picker, session, setFromCode } = createSession('at-once');
      setFromCode(1, 'a');
      session.clear();

      session.setKeyFromCode('b');

      // No write: a set from code would take the cleared value as reported.
      expect(picker.value).to.be.null;
      expect(picker.reported).to.equal(1);
      expect(session.key).to.equal('b');
      expect(session.reported).to.eql({ value: 1, key: 'b' });
      expect(picker.keyChanges).to.equal(3);
    });

    it('holds a key that is the current or the reported key with a value it keeps', () => {
      const { session, setFromCode } = createSession('on-confirm');
      setFromCode(1, 'a');
      session.pick(2, 'b');
      const any = () => true;

      expect(session.holdsKey('b', any)).to.be.true;
      expect(session.holdsKey('a', any)).to.be.true;
      expect(session.holdsKey('c', any)).to.be.false;
      expect(session.holdsKey('b', (value) => value === 2)).to.be.true;
      expect(session.holdsKey('a', (value) => value === 2)).to.be.false;
    });

    it('runs `keyChanged` only when the key changes', () => {
      const { picker, session } = createSession('on-confirm');

      session.pick(2, 'a');
      session.pick(3, 'a');
      session.pick(3);
      expect(picker.keyChanges).to.equal(1);

      session.cancel();
      expect(picker.keyChanges).to.equal(2);
    });

    it('keeps a value that the handler of the key report sets from code', () => {
      const { picker, session } = createSession('at-once');
      picker.onKeyReport = () => session.setFromCode(5);

      session.pick(2, 'a');

      expect(picker.value).to.equal(5);
      expect(session.key).to.be.null;
      expect(session.reported).to.eql({ value: 5, key: null });
      expect(picker.log).to.eql([{ key: 'a' }, { value: 5 }]);
    });
  });
});
