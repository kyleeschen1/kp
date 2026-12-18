import assert from 'node:assert/strict';
import test from 'node:test';
import { authorJourney, loadGuide } from '../scripts/author-journey.ts';
import { inverse, collision } from '../content/authoring/journeys/inverse.ts';
import { createMatrixVectorRuntime } from '../src/math-resources/public-api.ts';
import { JourneyGap, pinMember } from '../src/fraction-notebook/journey-address.ts';
import { assembleGuide } from '../src/fraction-notebook/journey-author.ts';
import { linearReading, resolveJourney, type Passage } from '../src/fraction-notebook/journey-compose.ts';
import { prepareMathNotebook } from '../src/fraction-notebook/math-document.ts';

const { guide, notebooks } = inverse;
const fail = (code: JourneyGap['code']) => (error: unknown) => error instanceof JourneyGap && error.code === code && !!error.message;
const change = (id: string, patch: Partial<Passage>) => ({ ...inverse, guide: {
  ...guide, passages: guide.passages.map(p => p.id === id ? { ...p, ...patch } : p)
} });

test('the entire argument remains available in order, without opening either detour', async () => {
  const { route } = resolveJourney(JSON.parse(JSON.stringify(inverse)));
  assert.equal(route.length, 6);
  const linear = linearReading(inverse);
  assert.equal(await authorJourney(['inverse']), linear);
  let position = -1;
  for (const reading of route) {
    assert.ok(linear.indexOf(reading.question) > position);
    position = linear.indexOf(reading.answer);
    assert.ok(position > linear.indexOf(reading.question));
    if (reading.detour) assert.ok(!linear.includes(reading.detour.answer));
  }
  assert.match(linear, /nonzero change/);
  assert.match(linear, /infinitely many/);
  assert.match(linear, /determinant/);
  assert.match(linear, /1 − 2t/);
  assert.equal(route[4]!.detour?.notebook, route[4]!.notebook);
  assert.equal(route[4]!.passage.at.member, 'column.1');
  assert.equal(route[4]!.detour?.passage.at.view, 'equation');
  assert.notEqual(route[4]!.detour?.evidence.id, route[4]!.evidence.id);
});

test('reopen an ordinary matrix or projection source, and read every matrix answer from the native evaluator', async () => {
  assert.deepEqual((await loadGuide('inverse')).journey, inverse);
  assert.match(await authorJourney(['--list']), /\binverse\b/);
  for (const p of guide.passages) {
    const raw: unknown = JSON.parse(await authorJourney(['inverse', '--notebook', p.id]));
    const { notebook } = prepareMathNotebook(p.id === 'projection' ? 'projection' : 'matrix', raw);
    assert.equal(notebook.id, p.at.notebookId);
    if (p.id === 'projection') continue;
    const runtime = createMatrixVectorRuntime(notebook.matrixResources![0]!);
    try {
      assert.deepEqual(runtime.sample().result, p.id === 'stretch' ? [2, 2] : p.id === 'new-map' ? [1, 2]
        : p.id === 'cancellation' || p.id === 'solve' ? [0, 5] : [0, 2]);
    } finally { runtime.dispose(); }
  }
  await assert.rejects(authorJourney(['../inverse']), fail('invalid-guide'));
  await assert.rejects(authorJourney(['inverse', '--notebook', 'unknown']), fail('missing-passage'));
});

test('authored identities survive rebuilding and new values require an explicit re-pin', () => {
  const a = collision('test-pair', [1, 1, 1, 1, 0, 1]);
  const b = collision('test-pair', [1, 1, 1, 1, 0, 1]);
  const other = collision('test-pair', [1, 1, 1, 1, 1, 0]);
  assert.deepEqual(a, b);
  assert.equal(a.passage.at.nodeId, other.passage.at.nodeId);
  assert.notEqual(a.passage.at.digest, other.passage.at.digest);
  const info = { id: 'conflict', title: 'Which input?', introduction: 'Compare these.' };
  assert.throws(() => assembleGuide(info, [a, other]), fail('source-conflict'));
});

test('missing or conflicting source, invented view, hidden evidence and stale claims fail closed', () => {
  const first = guide.passages[0]!, doc = notebooks[0]!;
  assert.throws(() => resolveJourney({ ...inverse, notebooks: notebooks.slice(1) }), fail('missing-source'));
  assert.throws(() => resolveJourney({ ...inverse, notebooks: [...notebooks, { ...doc, revision: 1 }] }), fail('source-conflict'));
  assert.throws(() => resolveJourney(change(first.id, { at: { ...first.at, view: 'stretch-grid' } })), fail('unsupported-view'));
  assert.throws(() => resolveJourney(change(first.id, { answer: first.question })), fail('invalid-prose'));
  assert.throws(() => resolveJourney({ ...inverse, notebooks: [{ ...doc, revision: 1 }, ...notebooks.slice(1)] }), fail('stale-source'));
  const hidden = { ...doc, cells: doc.cells.map(c => c.id === first.at.nodeId ? { ...c, folded: true } : c) };
  const at = pinMember(hidden, first.at.nodeId, first.at.member);
  assert.throws(() => resolveJourney({ ...change(first.id, { at }), notebooks: [hidden, ...notebooks.slice(1)] }), fail('unsupported-view'));
  assert.throws(() => resolveJourney({ ...inverse, chat: [] }), fail('invalid-guide'));
});

test('cycles, detours as prerequisites and orphaned evidence cannot hide a missing argument', () => {
  assert.throws(() => resolveJourney(change('collapse', { detour: 'collapse' })), fail('invalid-detour'));
  assert.throws(() => resolveJourney(change('projection', { detour: 'solve' })), fail('invalid-detour'));
  assert.throws(() => resolveJourney(change('collapse', { detour: 'nowhere' })), fail('missing-passage'));
  assert.throws(() => resolveJourney(change('area', { needs: ['vertical-projection'] })), fail('missing-premise'));
  assert.throws(() => resolveJourney({ ...inverse, guide: { ...guide, route: guide.route.slice(1) } }), fail('missing-premise'));
  assert.throws(() => resolveJourney({ ...inverse, guide: { ...guide, route: guide.route.slice(0, -1) } }), fail('invalid-guide'));
});
