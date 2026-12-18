import { sha256 } from '../kernel/sha256.ts';
import { array, exact, object, text } from './json.ts';
import { pinMember, resolveMember, type JourneyAddress, type JourneyMember } from './journey-address.ts';
import type { Reading } from './journey-compose.ts';

export const noteLimit = 1200;
export const supports = ['hint', 'reasoning', 'algebra'] as const;
export type Support = typeof supports[number];
export type ColumnFocus = Extract<JourneyMember, 'column.0' | 'column.1' | 'input' | 'result'>;
export const parts: readonly ColumnFocus[] = ['column.0', 'column.1', 'input', 'result'];

export interface FirstLook {
  readonly target: JourneyAddress;
  readonly prediction: string;
  readonly uncertainty: string;
  readonly revisionQuestion: string;
  readonly assistance: readonly Support[];
  readonly kept: boolean;
}

export type Memory = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export function returnKey(guide: string, reading: Reading) {
  // A revised prompt, even against the same numbers, opens a new private record.
  return 'kp.journey.private.v1.' + sha256(JSON.stringify([guide, reading.passage, reading.question]));
}

export function initialLook(reading: Reading): FirstLook {
  return { target: reading.passage.at, prediction: '', uncertainty: '', revisionQuestion: '', assistance: [], kept: false };
}

export function readLook(reading: Reading, value: unknown): FirstLook {
  const row = object(value);
  exact(row, ['target', 'prediction', 'uncertainty', 'revisionQuestion', 'assistance', 'kept']);
  const target = resolveMember(reading.notebook, row['target']);
  if (target.nodeId !== reading.evidence.id || (target.member !== reading.passage.at.member && !parts.some(p => p === target.member)))
    throw new Error('This note belongs to another part of the reading.');
  const assistance = array(row['assistance'], supports.length).map(v => {
    const kind = supports.find(s => s === v);
    if (!kind) throw new Error('Unknown kind of help.');
    return kind;
  });
  const kept = row['kept'];
  if (new Set(assistance).size !== assistance.length || typeof kept !== 'boolean') throw new Error('Invalid reading note.');
  return { target, prediction: text(row['prediction'], noteLimit), uncertainty: text(row['uncertainty'], noteLimit),
    revisionQuestion: text(row['revisionQuestion'], noteLimit), assistance, kept };
}

export type Reflection =
  | { type: 'point'; member: ColumnFocus }
  | { type: 'write'; field: 'prediction' | 'uncertainty' | 'revisionQuestion'; value: string }
  | { type: 'help'; kind: Support }
  | { type: 'keep' };

export function reflect(reading: Reading, before: FirstLook, action: Reflection): FirstLook {
  switch (action.type) {
    case 'point': return before.kept ? before : { ...before, target: pinMember(reading.notebook, reading.evidence.id, action.member) };
    case 'write': return before.kept && action.field !== 'revisionQuestion' ? before :
      { ...before, [action.field]: text(action.value, noteLimit) };
    case 'help': return before.assistance.includes(action.kind) ? before :
      { ...before, assistance: [...before.assistance, action.kind] };
    case 'keep': return { ...before, kept: true };
  }
}

export function privateLook(guide: string, reading: Reading, storage: () => Memory) {
  const key = returnKey(guide, reading);
  let state = initialLook(reading), last: string | null = null, warning = '';
  const unavailable = 'Keep a copy of your words. Changes are only held in this tab.';
  try {
    last = storage().getItem(key);
    if (last !== null) state = readLook(reading, JSON.parse(last));
  } catch { warning = 'The saved note could not be read. ' + unavailable; }

  function persist(next: string | null) {
    // A failed write must not block an explicit retry of deletion. Keep
    // the visible copy until we know the browser no longer has this record.
    const deleting = next === null;
    if (warning && !deleting) return false;
    const failed = deleting ? 'Could not confirm deletion. ' + unavailable : unavailable;
    try {
      const target = storage(), saved = target.getItem(key);
      if (saved !== last && !(deleting && saved === null)) {
        warning = 'Another tab changed this note. ' + (deleting ? 'It was not deleted. ' : '') + unavailable;
        return false;
      }
      if (deleting) {
        if (saved !== null) target.removeItem(key);
        if (target.getItem(key) !== null) { warning = failed; return false; }
      } else target.setItem(key, next);
      last = next;
      warning = '';
      return true;
    } catch { warning = failed; return false; }
  }
  return {
    current() { return { state, warning }; },
    record(action: Reflection) {
      const next = reflect(reading, state, action);
      if (next === state) return;
      state = next; persist(JSON.stringify(state));
    },
    clear() { if (persist(null)) state = initialLook(reading); }
  };
}
