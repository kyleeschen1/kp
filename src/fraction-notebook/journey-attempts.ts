import { newId, uuid, type UUID } from '../notebook/model.ts';
import { openAtomicRecord } from '../notebook/atomic-record.ts';
import { array, exact, object, text } from './json.ts';
import { JourneyGap } from './journey-address.ts';
import { resolveJourney } from './journey-compose.ts';
import { readPinned, type PinnedJourney } from './journey-transfer.ts';
import { readLook, returnKey, noteLimit, type FirstLook } from './journey-return.ts';

export type Encounter = 'prediction' | 'contrast';
export interface Attempt {
  readonly id: UUID;
  readonly edition: PinnedJourney;
  readonly passage: string;
  readonly questionKey: string;
  readonly encounter: Encounter;
  readonly response: FirstLook;
  readonly helpBeforeKeep: number;
}

export function practiceReading(edition: PinnedJourney, id: string) {
  const { route } = resolveJourney(edition.journey);
  const reading = route.find(r => r.passage.id === id);
  if (!reading) throw new JourneyGap('missing-passage', 'Choose a main question from this edition.');
  return reading;
}

export function revisit(value: unknown) {
  const v = object(value);
  exact(v, ['id', 'edition', 'passage', 'questionKey', 'encounter', 'response', 'helpBeforeKeep']);
  const edition = readPinned(v['edition']), passage = text(v['passage'], 80);
  const reading = practiceReading(edition, passage);
  const questionKey = returnKey(edition.journey.guide.id, reading);
  const response = readLook(reading, v['response']);
  const helpBeforeKeep = v['helpBeforeKeep'], encounter = v['encounter'];
  if (questionKey !== v['questionKey'] || !response.kept || (encounter !== 'prediction' && encounter !== 'contrast')
    || typeof helpBeforeKeep !== 'number' || !Number.isInteger(helpBeforeKeep)
    || helpBeforeKeep < 0 || helpBeforeKeep > response.assistance.length)
    throw new JourneyGap('invalid-attempt', 'Restore the original question, response and help history together.');
  const attempt: Attempt = { id: uuid(v['id']), edition, passage, encounter, questionKey, response, helpBeforeKeep };
  return { attempt, reading, requestedBefore: response.assistance.slice(0, helpBeforeKeep),
    requestedAfter: response.assistance.slice(helpBeforeKeep) };
}

export function keepAttempt(entry: Omit<Attempt, 'id' | 'questionKey'>): Attempt {
  const questionKey = returnKey(entry.edition.journey.guide.id, practiceReading(entry.edition, entry.passage));
  return revisit({ ...entry, id: newId(), questionKey }).attempt;
}

// Each saved attempt carries the actual edition. A later author edit or
// withdrawn publication cannot change the question the learner saw.
export function readAttempts(value: unknown): readonly Attempt[] {
  const items = array(value, 48).map(v => revisit(v).attempt);
  if (new Set(items.map(a => a.id)).size !== items.length)
    throw new JourneyGap('source-conflict', 'Keep a distinct ID for each attempt.');
  if (new TextEncoder().encode(JSON.stringify(items)).length > 2000000)
    throw new JourneyGap('invalid-attempt', 'This private history is full. Remove an attempt explicitly to make room.');
  return items;
}

export async function openAttempts() {
  const store = await openAtomicRecord<readonly Attempt[]>('kp.private-practice.v1', readAttempts, []);
  return {
    read: store.read, close: store.close,
    append(attempt: Attempt) {
      const entry = revisit(attempt).attempt;
      return store.change(previous => {
        if (previous.length >= 48) throw new JourneyGap('invalid-attempt', 'Choose an earlier attempt to remove before saving more.');
        return [...previous, entry];
      });
    },
    sharpen(id: UUID, previous: string, question: string) {
      return store.change(rows => {
        const current = rows.find(r => r.id === id);
        if (!current || current.response.revisionQuestion !== previous)
          throw new JourneyGap('source-conflict', 'Reopen this attempt before refining the question again.');
        const response = { ...current.response, revisionQuestion: text(question, noteLimit) };
        return rows.map(r => r === current ? { ...r, response } : r);
      });
    },
    forget(id: UUID) { return store.change(rows => rows.filter(r => r.id !== id)); }
  };
}
