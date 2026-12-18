import assert from 'node:assert/strict';
import test from 'node:test';
import { EditorState } from 'prosemirror-state';
import { history, undo } from 'prosemirror-history';
import { parseNotebookArgs } from '../scripts/author-notebook.ts';
import { readNotebook, type FractionNotebook } from '../src/fraction-notebook/model.ts';
import { toProse, fromProse } from '../src/fraction-notebook/schema.ts';
import { createMatrixNotebookRuntime } from '../src/fraction-notebook/matrix-runtime.ts';
import { editMatrixVectorDocument } from '../src/math-resources/data-api.ts';
import { createProjectionRuntime } from '../src/fraction-notebook/projection-runtime.ts';
import { editProjectionResource } from '../src/projection-explanation/resource.ts';
import { createCompositionRuntime } from '../src/fraction-notebook/composition-runtime.ts';
import { editCompositionResource } from '../src/composition-explanation/resource.ts';
import { createNotebookMathRuntime } from '../src/notebook/math-runtime.ts';
import { editCoefficient, editTangent } from '../src/notebook/math-model.ts';
import { compileExpression } from '../src/math/expression.ts';
import { prepareQuadraticForms } from '../src/math/authoring/quadratic-forms.ts';

// Exercise the stored source, the same edit transaction as the controller,
// and a return via undo. Re-evaluate from the portable bytes at each stop.
function lesson(id: string) {
  const doc = readNotebook(JSON.parse(JSON.stringify(parseNotebookArgs(['--example', id]))));
  const original = toProse(doc);
  function detour(value: NonNullable<FractionNotebook['mathematics' | 'matrixResources' | 'projectionResources' | 'compositionResources']>) {
    let state = EditorState.create({ doc: original, plugins: [history()] });
    state = state.apply(state.tr.setNodeAttribute(0, 'value', value));
    const saved = readNotebook(JSON.parse(JSON.stringify(fromProse(state.doc, doc))));
    assert.equal(saved.id, doc.id);
    assert.deepEqual(saved.cells, doc.cells);
    assert.equal(undo(state, tr => { state = state.apply(tr); }), true);
    assert.ok(state.doc.eq(original));
    const returned = fromProse(state.doc, saved);
    assert.deepEqual(returned, { ...doc, revision: saved.revision + 1 });
    return { saved, returned };
  }
  return { doc, detour };
}

test('matrix cancellation changes into reinforcement in the same three views', () => {
  const { doc, detour } = lesson('reference.matrix');
  const [source] = doc.matrixResources!;
  assert.ok(source);
  const runtime = createMatrixNotebookRuntime([source]);
  const { saved, returned } = detour([editMatrixVectorDocument(source, { kind: 'vector', field: 'y', text: '-2' })]);
  assert.equal(source.occurrences.length, 3);
  const results = [doc, saved, returned].map(d => {
    runtime.update(d.matrixResources!);
    return runtime.sample(source.id).result;
  });
  assert.deepEqual(results, [[0, 5], [4, -3], [0, 5]]);
  runtime.dispose();
});

test('a perpendicular direction gives zero projection, a zero direction gives no projection', () => {
  const { doc, detour } = lesson('reference.projection');
  const source = doc.projectionResources![0]!;
  const runtime = createProjectionRuntime([source]);
  function project(d: FractionNotebook) {
    runtime.update(d.projectionResources!);
    const result = runtime.read(source.id).source;
    return result.status === 'ready' ? result.model.projectionVector.map(v => v === 0 ? 0 : v) : result.status;
  }
  const { saved, returned } = detour([editProjectionResource(source, 3, '-2')]);
  assert.deepEqual(project(saved), [0, 0]);
  const zero = editProjectionResource(editProjectionResource(source, 2, '0'), 3, '0');
  assert.equal(project(detour([zero]).saved), 'undefined');
  assert.deepEqual(project(returned), [3, 3]);
  runtime.dispose();
});

test('swapping maps changes the image while preserving signed area, including collapse', () => {
  const { doc, detour } = lesson('reference.composition');
  const source = doc.compositionResources![0]!;
  const runtime = createCompositionRuntime([source]);
  const { saved, returned } = detour([editCompositionResource(source, 4, '0')]);
  for (const d of [doc, saved, returned]) {
    runtime.update(d.compositionResources!);
    const { ab, ba } = runtime.read(source.id).source;
    assert.notDeepEqual(ab.matrix, ba.matrix);
    assert.equal(ab.signedArea, ba.signedArea);
    assert.equal(ab.signedArea, d === saved ? 0 : 2);
  }
  runtime.dispose();
});

test('two real roots coalesce at the vertex and separate on return', () => {
  const { doc, detour } = lesson('reference.quadratic');
  const source = doc.mathematics!.resources[0]!;
  if (source.kind !== 'quadratic') assert.fail();
  const { saved, returned } = detour({ schemaVersion: 1, resources: [editCoefficient(source, 'c', '1')] });
  for (const d of [doc, saved, returned]) {
    const f = d.mathematics!.resources[0]!;
    if (f.kind !== 'quadratic') assert.fail();
    const { factored } = prepareQuadraticForms(f.coefficients);
    if (factored.kind !== 'available') assert.fail();
    assert.equal(factored.parameters.multiplicity, d === saved ? 'repeated' : 'distinct');
    assert.equal(factored.parameters.roots[0], d === saved ? 1 : -1);
    if (d !== saved) assert.equal(factored.parameters.roots[1], 3);
  }
});

for (const kind of ['derivative', 'tangent'] as const) {
  test(kind + ' remains linked to the original curve after an edit, reload and return', () => {
    const { doc, detour } = lesson('math.' + kind);
    const [f, dependent] = doc.mathematics!.resources;
    if (f?.kind !== 'quadratic' || !dependent || dependent.kind === 'quadratic') assert.fail();
    assert.equal(dependent.source, f.id);
    const runtime = createNotebookMathRuntime(doc.id);
    const { saved, returned } = detour({ schemaVersion: 1, resources: dependent.kind === 'tangent'
      ? [f, editTangent(dependent, '2')] : [editCoefficient(f, 'c', '0'), dependent] });
    for (const d of [doc, saved, returned]) {
      runtime.update(d.mathematics!);
      const curve = compileExpression(runtime.expression(f.id)), line = compileExpression(runtime.expression(dependent.id));
      if (kind === 'derivative') {
        assert.equal(curve({ x: 0 }), d === saved ? 0 : -4);
        assert.equal(line({ x: 2 }), 11);
      } else {
        const x = d === saved ? 2 : -1;
        assert.equal(line({ x }), curve({ x }));
        assert.equal(line({ x: x + 1 }) - line({ x }), 2 * x);
      }
    }
    runtime.dispose();
  });
}
