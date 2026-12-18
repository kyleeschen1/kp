import assert from 'node:assert/strict';
import test from 'node:test';
import { authorNotebook } from '../scripts/author-notebook.ts';
import { createMatrixVectorRuntime, editMatrixVectorDocument } from '../src/math-resources/public-api.ts';
import { newId } from '../src/notebook/model.ts';
import { readNotebook } from '../src/fraction-notebook/model.ts';
import { inspectMember, pinMember, readAddress, resolveMember } from '../src/fraction-notebook/journey-address.ts';

function example() {
  const doc = authorNotebook('matrix', ['1','2','2','4','1','0'], 'What went in?', 'Try a second input.');
  const source = doc.matrixResources![0]!;
  const cell = doc.cells[3]!;
  return { doc, source, cell, address: pinMember(doc, cell.id, 'column.1') };
}

test('a pin names the original column or entry even after a portable round trip', () => {
  const { doc, source, cell, address } = example();
  const runtime = createMatrixVectorRuntime(source);
  try {
    const product = runtime.explanation().product;
    assert.equal(address.semanticId, product.leftParts.column(1).id);
    assert.equal(address.view, 'columns');
    assert.equal(pinMember(doc, cell.id, '10').semanticId, product.leftParts.cell(1, 0).id);
    assert.equal(pinMember(doc, cell.id, 'result').semanticId, runtime.sample().product.id);
    assert.equal(pinMember(doc, cell.id, 'input').semanticId, runtime.sample().vector.id);
    assert.deepEqual(resolveMember(JSON.parse(JSON.stringify(doc)), JSON.parse(JSON.stringify(address))), address);
  } finally { runtime.dispose(); }
});

test('an edit, including undo followed by a competing edit, requires deliberate review', () => {
  const { doc, source, address } = example();
  const revise = (text: string) => readNotebook({ ...doc, revision: 1,
    matrixResources: [editMatrixVectorDocument(source, { kind: 'matrix', field: 'a11', text })] });
  const reordered = { ...doc, revision: 1, cells: [...doc.cells].reverse() };
  const next = inspectMember(reordered, address);
  assert.equal(next.status, 'review');
  assert.equal(next.current.semanticId, address.semanticId);
  assert.equal(next.current.nodeId, address.nodeId);
  assert.deepEqual(resolveMember(reordered, next.current), next.current);
  const left = inspectMember(revise('3'), address).current;
  assert.throws(() => resolveMember(revise('5'), left), { code: 'stale-source' });
  assert.throws(() => inspectMember(revise('-'), address), { code: 'invalid-draft' });
  assert.deepEqual(resolveMember(doc, address), address);
});

test('removal, replacement and malformed targets never fall through to an adjacent cell', () => {
  const { doc, source, cell, address } = example();
  const copy = { ...cell, id: newId() };
  assert.throws(() => pinMember({ ...doc, cells: [...doc.cells, copy] }, cell.id, 'input'), /own view occurrence/);
  assert.throws(() => resolveMember({ ...doc, cells: doc.cells.map(c => c === cell ? copy : c) }, address), { code: 'missing-target' });
  assert.throws(() => resolveMember({ ...doc, id: newId() }, address), { code: 'changed-target' });
  assert.throws(() => resolveMember(doc, { ...address, occurrence: source.occurrences[0]!.id }), { code: 'changed-target' });
  assert.throws(() => resolveMember(doc, { ...address, member: 'column.0' }), { code: 'changed-target' });
  for (const raw of [null, { ...address, nodeId: 2 }, { ...address, href: 'about:blank' },
    { ...address, digest: 0 }, { ...address, revision: -1 }]) assert.throws(() => readAddress(raw), { code: 'invalid-address' });
  assert.throws(() => readAddress({ ...address, member: 'column.2' }), { code: 'unsupported-member' });
});

test('other notebook families own their mathematical occurrence and reject cross-family members', () => {
  for (const kind of ['derivative', 'tangent', 'quadratic', 'projection', 'composition'] as const) {
    const size = kind === 'composition' ? 8 : kind === 'projection' || kind === 'tangent' ? 4 : 3;
    const doc = authorNotebook(kind, Array.from({ length: size }, () => '1'), 'Look here.', 'Try again.');
    const cell = doc.cells.at(-2)!;
    const address = pinMember(doc, cell.id, kind);
    assert.equal(address.occurrence, cell.id);
    assert.deepEqual(resolveMember(doc, address), address);
    assert.throws(() => pinMember(doc, cell.id, 'column.1'), { code: 'unsupported-member' });
  }
});
