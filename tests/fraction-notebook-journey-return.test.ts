import assert from 'node:assert/strict';
import test from 'node:test';
import { inverse } from '../content/authoring/journeys/inverse.ts';
import { journeyLimit, resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { pinMember } from '../src/fraction-notebook/journey-address.ts';
import { readingInput } from '../src/fraction-notebook/journey-evidence.ts';
import { readPlace, beginning } from '../src/fraction-notebook/journey-place.ts';
import { privateLook, readLook, returnKey, noteLimit, type Memory } from '../src/fraction-notebook/journey-return.ts';

const { route } = resolveJourney(inverse);
const first = route.find(p => p.passage.id === 'cancellation')!;
const key = returnKey('inverse', first);
const memory = () => {
  const values = new Map<string, string>();
  const source: Memory = { getItem: k => values.get(k) ?? null, setItem(k, v) { values.set(k, v); }, removeItem(k) { values.delete(k); } };
  return { values, source, open: () => privateLook('inverse', first, () => source) };
};

test('a reader can point first, preserve their prediction and sharpen a question after asking for help', () => {
  const { open, values } = memory(), tab = open();
  tab.record({ type: 'point', member: 'column.0' });
  tab.record({ type: 'write', field: 'prediction', value: 'It must be singular.' });
  tab.record({ type: 'write', field: 'uncertainty', value: 'Does the first coordinate disappear?' });
  tab.record({ type: 'keep' });
  tab.record({ type: 'help', kind: 'algebra' });
  const next = open();
  next.record({ type: 'help', kind: 'algebra' });
  next.record({ type: 'point', member: 'input' });
  next.record({ type: 'write', field: 'prediction', value: 'Edited after the reveal.' });
  next.record({ type: 'write', field: 'revisionQuestion', value: 'How would I know to try elimination?' });
  const { state, warning } = open().current();
  assert.equal(state.target.member, 'column.0');
  assert.equal(state.target.nodeId, first.evidence.id);
  assert.equal(state.prediction, 'It must be singular.');
  assert.equal(state.uncertainty, 'Does the first coordinate disappear?');
  assert.deepEqual(state.assistance, ['algebra']);
  assert.match(state.revisionQuestion, /elimination/);
  assert.equal(warning, '');
  assert.equal(values.size, 1);
  assert.ok(!JSON.stringify(inverse).includes('elimination'));
  open().clear();
  assert.equal(values.size, 0);
});

test('unfinished work can be recovered but a different guide, question, cell or revision cannot inherit it', () => {
  const { open } = memory(), tab = open();
  tab.record({ type: 'write', field: 'prediction', value: 'Maybe' });
  const note = open().current().state;
  assert.equal(note.prediction, 'Maybe');
  assert.equal(note.kept, false);
  assert.throws(() => readLook(first, { ...note, uncertainty: 'x'.repeat(noteLimit + 1) }));
  assert.throws(() => readLook(first, { ...note, target: first.detour!.passage.at }));
  assert.throws(() => readLook(first, { ...note, target: { ...note.target, revision: 42 } }));
  const changed = { ...first.notebook, revision: first.notebook.revision + 1 };
  const at = pinMember(changed, first.evidence.id, 'column.1');
  assert.notEqual(returnKey('inverse', { ...first, passage: { ...first.passage, at } }), key);
  assert.notEqual(returnKey('inverse', { ...first, question: 'A new question' }), key);
  assert.notEqual(returnKey('elsewhere', first), key);
});

test('unavailable storage, a corrupt record or a sequential stale tab cannot destroy the last good words', () => {
  const { open, values } = memory(), tab = open(), stale = open();
  tab.record({ type: 'write', field: 'prediction', value: 'First' });
  stale.record({ type: 'write', field: 'prediction', value: 'Second' });
  stale.clear();
  assert.match(stale.current().warning, /Another tab/);
  assert.equal(open().current().state.prediction, 'First');
  values.set(key, '{truncated');
  const broken = open();
  broken.record({ type: 'help', kind: 'hint' });
  assert.match(broken.current().warning, /could not be read/);
  assert.equal(values.get(key), '{truncated');
  const blocked = privateLook('inverse', first, () => { throw new Error('blocked'); });
  blocked.record({ type: 'write', field: 'prediction', value: 'In memory' });
  assert.match(blocked.current().warning, /only held in this tab/);
  assert.equal(blocked.current().state.prediction, 'In memory');
});

test('a confirmed delete clears the form only after removal, and can retry a refused delete', () => {
  for (const failure of ['refuse', 'ignore']) {
    const { source, open, values } = memory();
    const tab = open(), remove = source.removeItem;
    tab.record({ type: 'write', field: 'uncertainty', value: 'Can I undo that step?' });
    tab.record({ type: 'keep' });
    const kept = tab.current().state;
    source.removeItem = () => { if (failure === 'refuse') throw new Error('denied'); };
    tab.clear();
    assert.deepEqual(tab.current().state, kept);
    assert.match(tab.current().warning, /could not confirm deletion/i);
    assert.deepEqual(open().current().state, kept);
    source.removeItem = remove;
    tab.clear();
    assert.equal(values.size, 0);
    assert.deepEqual(tab.current(), open().current());
  }
});

test('deleting a draft never erases another tab’s update, even after retrying', () => {
  const { open } = memory();
  const original = open();
  original.record({ type: 'write', field: 'prediction', value: 'First' });
  const later = open();
  later.record({ type: 'write', field: 'prediction', value: 'Revised' });
  original.clear();
  original.clear();
  assert.equal(original.current().state.prediction, 'First');
  assert.match(original.current().warning, /Another tab.*not deleted/);
  assert.equal(open().current().state.prediction, 'Revised');
  later.clear();
  original.clear();
  assert.deepEqual(original.current(), open().current());
});

test('history admits only finite scroll geometry and bounded disclosures, while reading admits one native view', () => {
  for (const field of ['mainTop', 'sideTop', 'width', 'height']) for (const bad of [NaN, -1, Infinity, {}, 'invalid'])
    assert.equal(readPlace({ ...beginning, [field]: bad }), undefined);
  assert.equal(readPlace({ ...beginning, prediction: 'leak' }), undefined);
  assert.deepEqual(readPlace(beginning), beginning);
  const expanded = { ...beginning, open: Array.from({ length: journeyLimit }, (_, i) => 'part-' + i + '-answer') };
  assert.deepEqual(readPlace(expanded), expanded);
  assert.equal(readPlace({ ...expanded, open: Array(5 * journeyLimit + 1).fill('answer') }), undefined);
  for (const reading of route.flatMap(r => r.detour ? [r, r.detour] : [r])) {
    const input = readingInput(reading);
    assert.equal(input.id, reading.notebook.id);
    assert.deepEqual(input.cells, [reading.evidence]);
    assert.ok(reading.notebook.cells.length >= 3);
  }
});
