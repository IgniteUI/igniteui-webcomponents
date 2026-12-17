import { expect } from '@open-wc/testing';

import {
  createRecordingPicker,
  type ReportEntry,
} from '#internals/testing/commit-session.spec.js';
import { fc } from '#internals/testing/fast-check-setup.spec.js';
import type { CommitPolicy } from './commit-session.js';

type Value = number | null;
type Key = string | null;

type Step =
  | { op: 'pick' | 'commitEdit' | 'setFromCode'; value: Value; key?: Key }
  | { op: 'policy'; policy: CommitPolicy }
  | { op: 'confirm' | 'cancel' | 'clear' | 'blur' };

type Entry = ReportEntry<number, string>;

const valueArb: fc.Arbitrary<Value> = fc.constantFrom(null, 1, 2, 3);
const policyArb: fc.Arbitrary<CommitPolicy> = fc.constantFrom(
  'at-once',
  'on-confirm'
);

const stepArb: fc.Arbitrary<Step> = fc.oneof(
  fc.record({
    op: fc.constantFrom(
      'pick' as const,
      'commitEdit' as const,
      'setFromCode' as const
    ),
    value: valueArb,
  }),
  fc.record({ op: fc.constant('policy' as const), policy: policyArb }),
  fc.record({
    op: fc.constantFrom(
      'confirm' as const,
      'cancel' as const,
      'clear' as const,
      'blur' as const
    ),
  })
);

/** The steps of `stepArb`, and a pick and a value from code with a key. */
const keyStepArb: fc.Arbitrary<Step> = fc.oneof(
  stepArb,
  fc.record({
    op: fc.constantFrom('pick' as const, 'setFromCode' as const),
    value: valueArb,
    key: fc.constantFrom(null, 'a', 'b'),
  })
);

const isKeyReport = (entry: Entry): entry is { key: Key } => 'key' in entry;

/**
 * Runs `steps` on a recording picker and yields after each one, with the reports of the
 * step. It checks that Cancel restores the value and the key from before the draft.
 */
function* drive(initial: Value, initialPolicy: CommitPolicy, steps: Step[]) {
  const { picker, session, setFromCode } = createRecordingPicker<
    number,
    string
  >(initialPolicy, initial);

  // The model: the value and the key before the draft.
  let beforeDraft: { value: Value; key: Key } | undefined;

  for (const step of steps) {
    const before = picker.log.length;
    const reportedKey = session.reported.key;
    const onConfirm = picker.policy === 'on-confirm';

    switch (step.op) {
      case 'policy':
        picker.policy = step.policy;
        break;
      case 'setFromCode':
        setFromCode(step.value, step.key);
        beforeDraft = undefined;
        break;
      case 'pick':
        if (!onConfirm) beforeDraft = undefined;
        else beforeDraft ??= { value: picker.value, key: session.key };
        session.pick(step.value, step.key);
        break;
      case 'cancel':
        session.cancel();
        if (beforeDraft !== undefined) {
          expect(picker.value).to.equal(beforeDraft.value);
          expect(session.key).to.equal(beforeDraft.key);
          beforeDraft = undefined;
        }
        break;
      case 'confirm':
        session.confirm();
        if (onConfirm) beforeDraft = undefined;
        break;
      case 'commitEdit':
        session.commitEdit(step.value);
        beforeDraft = undefined;
        break;
      case 'clear':
        session.clear();
        beforeDraft = undefined;
        break;
      case 'blur':
        session.blur();
        break;
    }

    yield {
      step,
      picker,
      session,
      reportedKey,
      log: picker.log.slice(before),
      drafting: beforeDraft !== undefined,
      // A value from code, a clear, Cancel and a pick under `on-confirm` report nothing.
      silent:
        ['setFromCode', 'clear', 'cancel'].includes(step.op) ||
        (step.op === 'pick' && onConfirm),
    };
  }
}

/**
 * Checks after each step that:
 * - a report carries the value, and changes the reported value, except a pick under `at-once`
 * - a value from code, a clear, Cancel and a pick under `on-confirm` report nothing
 * - Cancel restores the value from before the draft
 * - after a blur, no change is left unreported, except a draft
 */
function run(initial: Value, initialPolicy: CommitPolicy, steps: Step[]): void {
  // The model: the reported value.
  let reported = initial;

  for (const { step, picker, log, drafting, silent } of drive(
    initial,
    initialPolicy,
    steps
  )) {
    const reports = log.flatMap((entry) =>
      isKeyReport(entry) ? [] : [entry.value]
    );
    expect(reports.length).to.be.at.most(1);

    if (silent) {
      expect(reports).to.eql([]);
    }

    if (step.op === 'setFromCode') {
      reported = step.value;
    }

    if (reports.length) {
      if (step.op !== 'pick') expect(reports[0]).not.to.equal(reported);
      reported = reports[0];
    }

    if (step.op === 'blur' && !drafting) {
      expect(picker.value).to.equal(reported);
    }
  }
}

/**
 * Checks after each step with range keys that:
 * - a write with a key takes the key
 * - Cancel restores the value and the key from before the draft
 * - the reported key changes only by a key report or a set from code, and a key report changes it
 * - a key report comes before the value report of the same action, at most one of each
 * - a value from code, a clear, Cancel and a pick under `on-confirm` report no key
 */
function runKeys(
  initial: Value,
  initialPolicy: CommitPolicy,
  steps: Step[]
): void {
  for (const { step, session, reportedKey, log, silent } of drive(
    initial,
    initialPolicy,
    steps
  )) {
    if ('key' in step && step.key !== undefined) {
      expect(session.key).to.equal(step.key);
    }

    const keyReports = log.filter(isKeyReport);
    expect(keyReports.length).to.be.at.most(1);
    expect(log.length - keyReports.length).to.be.at.most(1);
    if (keyReports.length) {
      expect(log[0]).to.equal(keyReports[0]);
    }

    if (silent) {
      expect(keyReports).to.eql([]);
    }

    if (step.op === 'setFromCode') {
      expect(session.reported.key).to.equal(session.key);
    } else if (keyReports.length) {
      expect(keyReports[0]).to.eql({ key: session.reported.key });
      expect(session.reported.key).not.to.equal(reportedKey);
    } else {
      expect(session.reported.key).to.equal(reportedKey);
    }
  }
}

describe('Commit session', () => {
  describe('Properties', () => {
    it('keeps the commit rules for any sequence of actions', async () => {
      await fc.assert(
        fc.property(
          valueArb,
          policyArb,
          fc.array(stepArb, { maxLength: 25 }),
          run
        )
      );
    });

    it('keeps the range key rules for any sequence of actions', async () => {
      await fc.assert(
        fc.property(
          valueArb,
          policyArb,
          fc.array(keyStepArb, { maxLength: 25 }),
          runKeys
        )
      );
    });
  });
});
