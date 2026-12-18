import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { EditorState } from 'prosemirror-state';
import { history, undo, redo } from 'prosemirror-history';
import { mathReferenceCatalog, mathLibraryCatalog, mathLibraryRows } from '../src/math-discovery/library.ts';
import { mathCapabilityCatalog } from '../src/math-discovery/catalog.ts';
import { findMath } from '../scripts/find-math.ts';
import { parseNotebookArgs } from '../scripts/author-notebook.ts';
import { matchRows } from '../src/editor-rows/matching.ts';
import { matchesFacets } from '../src/editor-rows/model.ts';
import { captureMatrixInsertion, matrixInsertionTransaction, createInsertedMatrix, defaultMatrixInputs } from '../src/fraction-notebook/matrix-insertion.ts';
import { readNotebook } from '../src/fraction-notebook/model.ts';
import { toProse, fromProse, matrixResourcesIn } from '../src/fraction-notebook/schema.ts';
import { createMatrixVectorRuntime } from '../src/math-resources/public-api.ts';

const fixture = () => readNotebook(JSON.parse(readFileSync(new URL('../content/notebooks/matrix-object-exemplar.json', import.meta.url), 'utf8')));
test('library covers exactly the accepted references and capability IDs with actual source links', () => {
  const html = readFileSync(new URL('../experiments/math-reference/index.html', import.meta.url), 'utf8');
  const links = [...html.matchAll(/<a data-reference href="([^"]+)">([^<]+)<\/a>/g)].map(match => [match[1], match[2]]);
  assert.deepEqual(mathReferenceCatalog.map(entry => [entry.href, entry.title]), links);
  assert.deepEqual(mathLibraryCatalog.filter(entry => entry.kind === 'capability').map(entry => entry.id), mathCapabilityCatalog.map(entry => entry.id));
  assert.equal(new Set(mathLibraryCatalog.map(entry => entry.id)).size, 16);
  for (const entry of mathLibraryCatalog) {
    assert.ok(existsSync(new URL(`../${entry.source}`, import.meta.url)), entry.source);
    assert.ok(entry.requirements.length); assert.match(entry.href, /^\/experiments\//);
  }
});
test('library finds questions, properties and representations before any editor or object exists', () => {
  const rows = mathLibraryRows();
  for (const [query, id] of [['perpendicular', 'reference.projection'], ['real roots', 'reference.quadratic'],
    ['determinant', 'reference.composition'], ['3D', 'reference.section'], ['matrix.graph', 'matrix.graph']] as const) {
    assert.ok(matchRows(rows, query).some(match => match.row.id === id), query);
  }
  const capabilities = rows.filter(row => matchesFacets(row, { kind: ['capability'], family: ['quadratic'] }));
  assert.deepEqual(capabilities.map(row => row.id), ['math.graph', 'math.derivative', 'math.tangent']);
  assert.ok(rows.every(row => row.actions.join() === 'inspect'));
});
test('guided insertion keeps source, all views and identity atomic through undo, redo and export', () => {
  const notebook = fixture(); let state = EditorState.create({ doc: toProse(notebook), plugins: [history()] });
  const original = state.doc, captured = captureMatrixInsertion(state);
  const apply = (tr: import('prosemirror-state').Transaction) => { state = state.apply(tr); };
  apply(matrixInsertionTransaction(state, captured, defaultMatrixInputs, ['equation', 'graph', 'columns']));
  const resources = matrixResourcesIn(state.doc), added = resources.at(-1)!;
  assert.equal(resources.length, notebook.matrixResources!.length + 1);
  const runtime = createMatrixVectorRuntime(added); assert.deepEqual(runtime.sample().result, [0, 5]); runtime.dispose();
  const saved = readNotebook(JSON.parse(JSON.stringify(fromProse(state.doc, notebook))));
  assert.equal(saved.cells.filter(cell => cell.type === 'matrixObject' && cell.resource === added.id).length, 3);
  assert.deepEqual(saved.matrixResources!.at(-1), added);
  assert.ok(undo(state, apply)); assert.ok(state.doc.eq(original));
  assert.ok(redo(state, apply)); assert.deepEqual(matrixResourcesIn(state.doc).at(-1), added);
  const again = createInsertedMatrix(defaultMatrixInputs, ['equation']);
  const previous = new Set([added.id, added.matrix.id, added.vector.id, added.result.id, ...added.occurrences.map(view => view.id)]);
  for (const id of [again.id, again.matrix.id, again.vector.id, again.result.id, ...again.occurrences.map(view => view.id)]) assert.equal(previous.has(id), false);
});
test('insertion rejects partial drafts, unsupported views, stale documents and other notebook families without mutation', () => {
  const notebook = fixture(), state = EditorState.create({ doc: toProse(notebook) }), captured = captureMatrixInsertion(state);
  for (const text of ['', '-', '1e3', '11', 'NaN', 'Infinity']) {
    assert.throws(() => matrixInsertionTransaction(state, captured, { ...defaultMatrixInputs, x: text }, ['equation']), /decimal number/);
    assert.equal(state.doc, captured.doc);
  }
  assert.throws(() => createInsertedMatrix(defaultMatrixInputs, ['graph']), /Keep inputs/);
  assert.throws(() => createInsertedMatrix(defaultMatrixInputs, ['equation', 'equation']), /Keep inputs/);
  const changed = state.apply(state.tr.setNodeAttribute(0, 'value', [...notebook.matrixResources!]));
  assert.throws(() => matrixInsertionTransaction(changed, captured, defaultMatrixInputs, ['equation']), /notebook changed/);
  const quadratic = readNotebook(JSON.parse(readFileSync(new URL('../content/notebooks/math-object-exemplar.json', import.meta.url), 'utf8')));
  const other = EditorState.create({ doc: toProse(quadratic) });
  assert.throws(() => matrixInsertionTransaction(other, captureMatrixInsertion(other), defaultMatrixInputs, ['equation']), /matrix notebook/);
});
test('guided insertion enforces notebook capacity and undo releases its last complete source', () => {
  let state = EditorState.create({ doc: toProse(fixture()), plugins: [history()] });
  const apply = (tr: import('prosemirror-state').Transaction) => { state = state.apply(tr); };
  for (let index = 1; index < 16; index++) apply(matrixInsertionTransaction(state, captureMatrixInsertion(state), defaultMatrixInputs, ['equation']));
  const full = state.doc;
  assert.throws(() => matrixInsertionTransaction(state, captureMatrixInsertion(state), defaultMatrixInputs, ['equation']), /sixteen/);
  assert.equal(state.doc, full);
  assert.ok(undo(state, apply)); assert.equal(matrixResourcesIn(state.doc).length, 15);
  apply(matrixInsertionTransaction(state, captureMatrixInsertion(state), defaultMatrixInputs, ['equation', 'graph']));
  assert.equal(matrixResourcesIn(state.doc).length, 16);
  assert.equal(redo(state, apply), false);
});

test('library discovery resolves exact IDs and authorable sources without inventing a notebook', () => {
  const kinds = new Set<string>();
  for (const { id } of mathLibraryCatalog) {
    const result = findMath(id);
    assert.equal(result.kind, 'matches');
    if (result.kind !== 'matches') throw new Error(id);
    assert.deepEqual(result.matches.map(m => m.id), [id]);
    const route = result.matches[0]!.author;
    if (route.kind === 'reference-only') {
      assert.ok(['reference.trig', 'reference.accumulation', 'reference.section'].includes(id));
      assert.throws(() => parseNotebookArgs(['--example', id]), /no portable/);
    } else {
      kinds.add(route.args[0]);
      assert.equal(route.fields.length, route.args[1].split(',').length);
      const doc = parseNotebookArgs(['--example', id]);
      assert.ok(doc.cells.length >= 4);
      assert.notEqual(doc.id, parseNotebookArgs(route.args).id);
    }
  }
  assert.equal(kinds.size, 6);
  assert.throws(() => parseNotebookArgs(['--example', 'order']), /exact/);
  assert.throws(() => parseNotebookArgs(['--example', 'reference.matrix', 'ignored']), /exact/);
});

test('question discovery ranks a bounded set and returns a gap for missing topics', () => {
  for (const [query, id] of [
    ['Why does order matter?', 'reference.composition'], ['Why does the result point straight up?', 'reference.matrix'],
    ['orthogonal', 'reference.projection'], ['real roots', 'reference.quadratic'], ['derivative', 'math.derivative'],
    ['tangent', 'math.tangent'], ['saddle', 'reference.section']
  ] as const) {
    const result = findMath(query);
    assert.equal(result.kind === 'matches' && result.matches[0]?.id, id);
  }
  for (const query of ['', 'why?', 'eigenvectors', 'third-order differential equation'])
    assert.equal(findMath(query).kind, 'gap');
});
