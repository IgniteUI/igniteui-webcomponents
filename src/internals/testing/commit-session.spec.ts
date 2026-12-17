import {
  type CommitPolicy,
  CommitSession,
} from '../../components/date-picker/commit-session.js';
import { equal } from '../utils/objects.js';

/** A key report or a value report of the recording picker. */
export type ReportEntry<T, K> = { key: K | null } | { value: T | null };

/**
 * A commit session over a recording picker whose value `initial` was set from
 * code. The picker keeps the reported value, as the form value of a picker does.
 * `log` records each key report and value report in order.
 */
export function createRecordingPicker<T, K = string>(
  policy: CommitPolicy,
  initial: T | null
) {
  const picker = {
    policy,
    value: initial,
    reported: initial,
    reports: [] as (T | null)[],
    keyChanges: 0,
    log: [] as ReportEntry<T, K>[],
    /** Runs inside each key report, as an event handler does. */
    onKeyReport: undefined as (() => void) | undefined,
  };

  const session = new CommitSession<T, K>({
    policy: () => picker.policy,
    read: () => picker.value,
    write: (value) => {
      picker.value = value;
    },
    // A set from code: the picker takes the value as reported.
    assign: (value) => {
      picker.value = value;
      picker.reported = value;
    },
    same: equal,
    keyChanged: () => {
      picker.keyChanges++;
    },
    reportKey: (key) => {
      picker.log.push({ key });
      picker.onKeyReport?.();
    },
    report: (force) => {
      if (force || !equal(picker.value, picker.reported)) {
        picker.reported = picker.value;
        picker.reports.push(picker.value);
        picker.log.push({ value: picker.value });
      }
    },
  });

  const setFromCode = (value: T | null, key?: K | null): void => {
    session.setFromCode(value, key);
  };

  setFromCode(initial);

  return { picker, session, setFromCode };
}
