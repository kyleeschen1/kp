import test from 'node:test';
import assert from 'node:assert/strict';
import { history, undo, undoDepth } from 'prosemirror-history';
import { EditorState, type Transaction } from 'prosemirror-state';
import inverse from '../content/authoring/journeys/inverse.ts';
import derivative from '../content/authoring/journeys/derivative.ts';
import { authorJourney } from '../scripts/author-journey.ts';
import { CommandRegistry } from '../src/editor-commands/registry.ts';
import { exampleIndex } from '../src/fraction-notebook/journey-search.ts';
import { previewNumber } from '../src/fraction-notebook/journey-proposal.ts';
import { resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { fromProse, toProse } from '../src/fraction-notebook/schema.ts';
import { createMatrixVectorRuntime } from '../src/math-resources/public-api.ts';

const index = exampleIndex([inverse, derivative]);
const query = 'Why does the result point straight up?';
const match = index.find(query);
assert.equal(match.kind, 'example');
const fixture = { at: match.example.at, field: 'y', value: '-2' };
const original = resolveJourney(inverse).route.find(r => r.passage.id === 'cancellation')!;

function author() {
  let notebook = original.notebook;
  let state = EditorState.create({ doc: toProse(notebook), plugins: [history()] });
  const registry = new CommandRegistry(() => ({ scope: 'notebook' }), () => {});
  const editor = {
    state: () => state, notebook: () => notebook,
    dispatch(tr: Transaction) {
      state = state.apply(tr);
      if (tr.docChanged) notebook = fromProse(state.doc, notebook);
    }
  };
  return { editor, registry, preview: (value: unknown = fixture) =>
    previewNumber(inverse, original.passage.id, value, editor, registry) };
}

test('one question retrieves one useful example, editable slots, constraints and a reproducible evidence pin', async () => {
  assert.equal(match.kind, 'example');
  const { example } = match;
  assert.equal(example.id, 'cancellation');
  assert.equal(example.at.member, 'column.1');
  assert.deepEqual(example.slots.map(s => s.field), ['a00','a01','a10','a11','x','y']);
  assert.ok(example.slots.every(s => s.proposal && s.limit === 10));
  assert.ok(!JSON.stringify(example).includes('new-map'));
  assert.deepEqual(JSON.parse(await authorJourney(['--find', query])), match);
  assert.deepEqual(JSON.parse(await authorJourney([example.guide, '--notebook', example.id])), original.notebook);
  for (const question of ['unsupported eigenvector animation', 'why?', 'tangent bitcoin', '']) assert.equal(index.find(question).kind, 'gap');
  const tangent = index.find('derivative/square-tangent');
  assert.equal(tangent.kind, 'example');
  assert.equal(tangent.example.slots.at(-1)!.limit, 4);
  assert.ok(tangent.example.slots.every(s => !s.proposal));
});

test('a qualified passage key never falls back to a near match, even through the author CLI', async () => {
  const id = 'inverse/stretch';
  const half = id.slice(0,-1);
  assert.equal(index.find(id).kind, 'example');
  assert.equal(index.find(half).kind, 'gap');
  assert.equal(JSON.parse(await authorJourney(['--find', half])).kind, 'gap');
  assert.equal(index.find('undo a stretch').kind, 'example');
});

test('reused detours have one discovery address and conflicting editions cannot win by input order', () => {
  const guide = inverse.guide;
  const repeat = { ...inverse, guide: { ...guide, passages: guide.passages.map(p =>
    p.id === 'stretch' ? { ...p, detour: 'projection' } : p) } };
  const repeated = exampleIndex([repeat, repeat]);
  assert.equal(repeated.count, guide.passages.length);
  assert.equal(repeated.find('inverse/projection').kind, 'example');
  for (const sources of [[inverse, repeat], [repeat, inverse]])
    assert.throws(() => exampleIndex(sources), { code: 'source-conflict' });
});

test('a recorded number suggestion previews both affected views. Accept exactly one change, then undo it', async () => {
  const { editor, preview } = author();
  const before = editor.state().doc;
  const review = preview();
  assert.equal(undoDepth(editor.state()), 0);
  assert.equal(editor.state().doc, before);
  assert.deepEqual([review.before, review.after], ['2', '-2']);
  assert.deepEqual(review.effects.refresh, ['cancellation', 'solve']);
  assert.deepEqual(review.effects.review, ['cancellation', 'solve', 'new-map']);
  const runtime = createMatrixVectorRuntime(review.candidate.matrixResources![0]!);
  try { assert.deepEqual(runtime.sample().result, [4, -3]); } finally { runtime.dispose(); }
  assert.equal((await review.accept.execute()).ok, true);
  assert.equal((await review.accept.execute()).ok, false);
  assert.equal(undoDepth(editor.state()), 1);
  assert.deepEqual(editor.notebook(), review.candidate);
  assert.ok(undo(editor.state(), editor.dispatch));
  assert.ok(editor.state().doc.eq(before));
  assert.equal(undoDepth(editor.state()), 0);
});

test('reject, editor change, undo back to identical content and disposal revoke the proposal', async () => {
  for (const action of ['reject', 'edit', 'undo', 'dispose']) {
    const { editor, preview, registry } = author(), pending = preview();
    if (action === 'reject') pending.reject();
    else if (action === 'dispose') registry.dispose();
    else {
      editor.dispatch(editor.state().tr.insertText('!', 3));
      if (action === 'undo') assert.ok(undo(editor.state(), editor.dispatch));
    }
    const before = editor.state();
    assert.ok(!(await pending.accept.execute()).ok);
    assert.equal(editor.state(), before);
  }
});

test('no second edit, target substitution, unsupported field, invalid decimal or stale notebook is admitted', () => {
  for (const override of [{ at: original.detour!.passage.at }, { at: { ...fixture.at, revision: 100 } }, { value: '-' },
    { value: '11' }, { value: 5 }, { value: '2.0' }, { editor: true }, { field: '__proto__' }, { value: '1e8' }, { changes: [] }]) {
    const { preview, registry } = author();
    assert.throws(() => preview({ ...fixture, ...override }));
    assert.equal(registry.descriptions().length, 0);
  }
});
