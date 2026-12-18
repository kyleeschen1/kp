import assert from 'node:assert/strict';
import test from 'node:test';
import { EditorState, type Transaction } from 'prosemirror-state';
import { history, undo, redo } from 'prosemirror-history';
import { authorNotebook } from '../src/fraction-notebook/author.ts';
import { fromProse, mathematicsIn, toProse } from '../src/fraction-notebook/schema.ts';
import { readNotebook } from '../src/fraction-notebook/model.ts';
import { derivePublished, publishQuadratic, refreshDerivatives, setDerivativeMode } from '../src/fraction-notebook/quadratic-reuse-data.ts';
import { confirmedPublication, samePublication } from '../src/fraction-notebook/local-publications.ts';
import { writeDerivatives } from '../src/fraction-notebook/quadratic-reuse.ts';
import { editCoefficient, deriveMathResource, readNotebookMathematics } from '../src/notebook/math-model.ts';
import { newId } from '../src/notebook/model.ts';
import { createNotebookMathRuntime } from '../src/notebook/math-runtime.ts';
import { compileExpression } from '../src/math/expression.ts';

function fixture() {
  const origin = authorNotebook('quadratic', ['1', '0', '0'], 'How steep?', 'Compare the slopes.');
  const source = origin.mathematics!.resources[0]!;
  assert.ok(source.kind === 'quadratic');
  const target = authorNotebook('quadratic', ['2', '3', '1'], 'Which curve?', 'Explain why.');
  const first = publishQuadratic([], origin.id, source, null);
  const newer = publishQuadratic(first, origin.id, editCoefficient(source, 'a', '3'), 1);
  return { source, target, origin, first, newer };
}

test('a source choice authorizes only its exact available publication, even after a revision fork', () => {
  const { first, newer } = fixture();
  const offered = first[0]!;
  const reloaded = structuredClone(offered);
  assert.equal(confirmedPublication(offered, reloaded), reloaded);
  assert.equal(samePublication(offered, reloaded), true);
  for (const other of [undefined, newer[0], { ...offered, owner: newId() }, { ...offered, withdrawn: true },
    { ...offered, source: newer[0]!.source }]) {
    assert.equal(samePublication(offered, other), false);
    assert.throws(() => confirmedPublication(offered, other), /reopen/i);
  }
  const gone = { ...offered, withdrawn: true };
  assert.throws(() => confirmedPublication(gone, gone), /withdrawn/);
});

test('two notebooks share a quadratic derivative with a private snapshot and one reversible transaction', () => {
  const { target, first, newer } = fixture();
  const editor = { state: EditorState.create({ doc: toProse(target), plugins: [history()] }),
    dispatch: (tr: Transaction) => { editor.state = editor.state.apply(tr); } };
  const derived = derivePublished(target.id, target.mathematics!, first[0]!, 'live');
  writeDerivatives(editor, derived.mathematics, derived.derivative.id);
  const live = derived.derivative;
  assert.notEqual(live.source, first[0]!.source.id);
  assert.ok(undo(editor.state, editor.dispatch));
  assert.ok(editor.state.doc.eq(toProse(target)));
  assert.ok(redo(editor.state, editor.dispatch));
  const local = target.mathematics!.resources[0]!;
  assert.ok(local.kind === 'quadratic');
  const current = mathematicsIn(editor.state.doc);
  const changed = editCoefficient(local, 'b', '7');
  writeDerivatives(editor, { ...current, resources: current.resources.map(r => r.id === local.id ? changed : r) });
  const saved = fromProse(editor.state.doc, target);
  const runtime = createNotebookMathRuntime(target.id);
  try {
    function slope() {
      const reopened = readNotebook(JSON.parse(JSON.stringify(fromProse(editor.state.doc, target))));
      assert.deepEqual(reopened.cells, saved.cells);
      assert.deepEqual(reopened.mathematics!.resources[0], changed);
      runtime.update(reopened.mathematics!);
      return compileExpression(runtime.expression(live.id))({ x: 2 });
    }
    assert.equal(slope(), 4);
    const result = refreshDerivatives(saved.mathematics!, newer);
    assert.deepEqual(result.changed, [live.id]);
    writeDerivatives(editor, result.mathematics);
    assert.equal(slope(), 12);
    assert.ok(undo(editor.state, editor.dispatch));
    assert.equal(slope(), 4);
    assert.ok(redo(editor.state, editor.dispatch));
    assert.equal(slope(), 12);
    assert.equal(refreshDerivatives(result.mathematics, newer).mathematics, result.mathematics);
  } finally { runtime.dispose(); }
});

test('pinned and withdrawn sources retain the last valid expression, and refresh is selective', () => {
  const { target, origin, source, first, newer } = fixture();
  const a = derivePublished(target.id, target.mathematics!, first[0]!, 'pinned');
  const b = derivePublished(target.id, a.mathematics, first[0]!, 'live');
  const current = refreshDerivatives(b.mathematics, newer);
  assert.deepEqual(current.changed, [b.derivative.id]);
  const follow = setDerivativeMode(current.mathematics, a.derivative.id, 'live');
  assert.deepEqual(refreshDerivatives(follow, newer, new Set([b.derivative.id])).changed, []);
  assert.deepEqual(refreshDerivatives(follow, newer).changed, [a.derivative.id]);
  const gone = publishQuadratic(newer, origin.id, source, 2, true);
  assert.throws(() => derivePublished(target.id, follow, gone[0]!, 'live'), /withdrawn/);
  for (const [reason, values] of [['withdrawn', gone], ['missing', []], ['stale', first],
    ['conflict', [{ ...newer[0]!, owner: newId() }]], ['conflict', [{ ...newer[0]!, source }]]] as const) {
    const next = refreshDerivatives(current.mathematics, values);
    assert.equal(next.mathematics, current.mathematics);
    assert.deepEqual(next.issues, [{ derivative: b.derivative.id, reason }]);
  }
});

test('invalid, captured and cross-owner updates cannot overwrite a published source or expose a snapshot for editing', () => {
  const { first, source, target, origin } = fixture();
  assert.throws(() => publishQuadratic(first, origin.id, source, null), /changed/);
  assert.throws(() => publishQuadratic(first, newId(), source, 1), /original/);
  assert.throws(() => publishQuadratic(first, origin.id, editCoefficient(source, 'a', '-'), 1), /complete/);
  assert.throws(() => derivePublished(origin.id, target.mathematics!, first[0]!, 'live'), /ordinary/);
  const { mathematics, derivative } = derivePublished(target.id, target.mathematics!, first[0]!, 'live');
  const input = mathematics.resources.find(r => r.id === derivative.source);
  assert.ok(input?.kind === 'quadratic');
  const changed = editCoefficient(input, 'c', '5');
  assert.throws(() => readNotebookMathematics({ ...mathematics, resources: [changed, derivative] }), /unmodified/);
  assert.throws(() => readNotebookMathematics({ ...mathematics, resources: [input, derivative, deriveMathResource(input, 'derivative')] }), /separate/);
  assert.throws(() => readNotebook({ ...target, mathematics, id: origin.id }), /different notebook/);
  assert.throws(() => readNotebook({ ...target, mathematics, cells: target.cells.map(c =>
    c.type === 'mathObject' ? { ...c, resource: input.id } : c) }), /uneditable/);
});
