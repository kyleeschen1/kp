import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { authorJourney } from '../scripts/author-journey.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { inverse } from '../content/authoring/journeys/inverse.ts';
import { editMatrixVectorDocument, editOccurrenceExtent } from '../src/math-resources/data-api.ts';
import { editCoefficient } from '../src/notebook/math-model.ts';
import { assembleGuide, lessonPart } from '../src/fraction-notebook/journey-author.ts';
import { resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { privateLook, type Memory } from '../src/fraction-notebook/journey-return.ts';
import { reviewRevisions } from '../src/fraction-notebook/journey-revision.ts';
import { readNotebook, proseText, type FractionNotebook } from '../src/fraction-notebook/model.ts';

function revise(doc: FractionNotebook, text: string) {
  return readNotebook({ ...doc, revision: doc.revision + 1,
    matrixResources: [editMatrixVectorDocument(doc.matrixResources![0]!, { kind: 'matrix', field: 'a11', text })] });
}

test('two edits refresh both uses but no neighboring views, leaving a private earlier prediction intact', () => {
  const views = reviewRevisions(inverse);
  const old = views.reading('cancellation')!, untouched = views.reading('new-map');
  const values = new Map<string, string>();
  const storage: Memory = { getItem: k => values.get(k) ?? null, setItem: (k,v) => values.set(k,v), removeItem: k => values.delete(k) };
  const before = privateLook('inverse', old, () => storage);
  before.record({ type: 'write', field: 'prediction', value: 'The zero means I lost x.' });
  before.record({ type: 'keep' });
  const once = revise(old.notebook, '3'), twice = revise(once, '-0.5');
  const first = views.compare(once);
  assert.deepEqual(first.refresh, ['cancellation', 'solve']);
  assert.deepEqual(first.review, ['cancellation', 'solve', 'new-map']);
  assert.throws(() => views.reviewed(first, first.changedPremises), { code: 'missing-premise' });
  const second = views.compare(twice);
  assert.deepEqual(second.refresh, first.refresh);
  assert.notEqual(first.digest, second.digest);
  assert.deepEqual(second.prose, []);
  assert.equal(views.reading('new-map'), untouched);
  assert.throws(() => views.reviewed(first, first.review), { code: 'stale-source' });
  const accepted = resolveJourney(views.reviewed(second, second.review)).route.find(r => r.passage.id === 'cancellation')!;
  assert.equal(accepted.notebook, accepted.detour!.notebook);
  assert.equal(accepted.passage.at.digest, second.digest);
  assert.equal(privateLook('inverse', accepted, () => storage).current().state.prediction, '');
  assert.deepEqual(privateLook('inverse', old, () => storage).current(), before.current());
  assert.equal(values.size, 1);
  assert.deepEqual(resolveJourney(inverse).route.find(r => r.passage.id === 'cancellation')!.notebook, old.notebook);
});

test('incomplete edits, racing branches and a deleted side question preserve the entire last preview', () => {
  const views = reviewRevisions(inverse);
  const doc = views.reading('cancellation')!.notebook;
  const good = revise(doc, '3'), receipt = views.compare(good), side = views.reading('solve')!;
  const prior = views.reading('cancellation');
  assert.throws(() => views.compare(revise(good, '-')), { code: 'invalid-draft' });
  assert.throws(() => views.reviewed(receipt, receipt.review), { code: 'stale-source' });
  assert.throws(() => views.compare({ ...good, revision: good.revision + 1,
    cells: good.cells.filter(c => c.id !== side.passage.question) }), { code: 'invalid-prose' });
  assert.throws(() => views.compare(revise(doc, '5')), { code: 'stale-source' });
  assert.throws(() => views.compare(doc, '00'), { code: 'stale-source' });
  assert.equal(views.reading('cancellation'), prior);
  assert.equal(views.reading('solve'), side);
  const undone = views.compare(doc, receipt.digest);
  assert.deepEqual(undone.review, []);
  assert.deepEqual(undone.refresh, ['cancellation', 'solve']);
  assert.deepEqual(views.reviewed(undone, []), inverse);
});

test('a viewport change affects one graph, prose affects just one question and downstream review is cumulative', () => {
  const views = reviewRevisions(inverse);
  const graph = views.reading('collapse')!, old = graph.notebook;
  const zoom = views.compare({ ...old, revision: old.revision + 1,
    matrixResources: [editOccurrenceExtent(old.matrixResources![0]!, graph.passage.at.occurrence, 9)] });
  assert.deepEqual(zoom.refresh, ['collapse']);
  assert.deepEqual(zoom.review, []);
  const side = views.reading('solve')!;
  const prompt = views.compare({ ...side.notebook, revision: side.notebook.revision + 1, cells: side.notebook.cells.map(c =>
    c.id === side.passage.question ? { ...c, content: [proseText('What did we eliminate?')] } : c) });
  assert.deepEqual(prompt.refresh, []);
  assert.deepEqual(prompt.prose, ['solve']);
  assert.deepEqual(prompt.review, ['solve']);
  const other = views.compare(revise(views.reading('collapse')!.notebook, '2'));
  assert.deepEqual(other.changedPremises, ['solve', 'collapse']);
  assert.deepEqual(new Set(other.review), new Set(inverse.guide.passages.map(p => p.id).filter(id => id !== 'stretch')));
});

test('a vertical translation cannot change the derivative formula, but its graph includes the source curve', () => {
  for (const view of ['graph', 'equation'] as const) {
    const part = lessonPart({ id: 'translate', purpose: 'A vertical shift', assumptions: 'Real line.', needs: [],
      teaches: 'constant', question: 'What changes?', hint: 'Shift up.', answer: 'The slope stays fixed.',
      model: { kind: 'derivative', view, values: [1, 0, 0] } });
    const views = reviewRevisions(assembleGuide({ id: 'translation', title: 'Translation', introduction: 'Move the curve.' }, [part]));
    const doc = part.notebook, math = doc.mathematics!;
    const edit = views.compare({ ...doc, revision: doc.revision + 1, mathematics: { ...math, resources: math.resources.map(r =>
      r.kind === 'quadratic' ? editCoefficient(r, 'c', '4') : r) } });
    assert.deepEqual(edit.refresh, view === 'graph' ? ['translate'] : []);
    assert.deepEqual(edit.review, ['translate']);
  }
});

test('the author command shows the affected passages without publishing text or changing pins', async () => {
  const doc = readNotebook(JSON.parse(await authorJourney(['inverse', '--notebook', 'cancellation'])));
  const file = 'tmp/codex/' + randomUUID() + '.json';
  await mkdir('tmp/codex', { recursive: true });
  await writeFile(file, JSON.stringify(revise(doc, '5')), { flag: 'wx' });
  try {
    const response = await authorJourney(['inverse', '--compare', file]);
    assert.deepEqual(JSON.parse(response).review, ['cancellation', 'solve', 'new-map']);
    assert.ok(!response.includes('column contributes'));
    assert.deepEqual(JSON.parse(await authorJourney(['inverse', '--notebook', 'cancellation'])), doc);
  } finally { await unlink(file); }
});
