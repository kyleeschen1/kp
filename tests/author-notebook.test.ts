import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { parseNotebookArgs, type ExampleKind } from '../scripts/author-notebook.ts';
import { readNotebook } from '../src/fraction-notebook/model.ts';
import { mathDocument, type MathNotebookKind } from '../src/fraction-notebook/math-document.ts';
import { restoreMathNotebook } from '../src/fraction-notebook/math-notebook-import.ts';
import { newId } from '../src/notebook/model.ts';
import { toProse, fromProse } from '../src/fraction-notebook/schema.ts';

const examples: Record<ExampleKind, string> = {
  matrix: '2,-1,1,2,1,2', projection: '4,2,1,1', composition: '1,1,0,1,2,0,0,1',
  quadratic: '1,-2,-3', derivative: '2,3,-4', tangent: '1,0,1,-1'
};
for (const [kind, values] of Object.entries(examples)) {
  test(`${kind} starts independent and preserves linked identities through JSON and the editor`, () => {
    const create = () => parseNotebookArgs([kind, values, 'Which terms matter?', 'What changes if you reverse the sign?']);
    const doc = create(), another = create();
    const reopen = readNotebook(JSON.parse(JSON.stringify(doc)));
    assert.deepEqual(reopen, doc);
    const edited = fromProse(toProse(reopen), reopen);
    assert.deepEqual(edited, { ...doc, revision: doc.revision + 1 });
    assert.notEqual(doc.id, another.id);
    const links = doc.cells.flatMap(c => 'resource' in c ? [c.resource] : []);
    assert.ok(links.length >= 2);
    assert.equal(links[0], links[1]);
    const independent = JSON.stringify(another);
    for (const id of [doc.id, ...doc.cells.map(cell => cell.id), ...links]) assert.ok(!independent.includes(id));
  });
}

test('authoring rejects incomplete drafts, unregistered operations and extra fields', () => {
  for (const args of [
    ['unknown', '1'], ['constructor', '1'], ['projection', '1,2,3'], ['projection', '1,,3,4'],
    ['matrix', '1,2,3,4,5,11'], ['composition', '1,2,3,4,5,6,7,8'], ['quadratic', '1,-,3'],
    ['derivative', '1,2,3,4'], ['tangent', '1,0,0,NaN']
  ]) assert.throws(() => parseNotebookArgs([...args, 'Predict', 'Return']));
  assert.throws(() => parseNotebookArgs(['projection', examples.projection, '  ', 'Return']));
});

test('CLI emits only notebook JSON on success and no partial output on error', () => {
  const make = (values: string) => spawnSync(process.execPath, ['scripts/author-notebook.ts', 'matrix', values, 'Why?', 'Revisit'], { encoding: 'utf8' });
  const good = make(examples.matrix);
  assert.equal(good.status, 0);
  assert.equal(readNotebook(JSON.parse(good.stdout)).matrixResources?.length, 1);
  const bad = make('1,0,0');
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, '');
  assert.match(bad.stderr, /a00/);
});

for (const kind of ['matrix', 'quadratic', 'projection', 'composition'] satisfies MathNotebookKind[]) {
  test(`${kind} restore keeps old storage keys, isolates imports and closes even on conflict`, async () => {
    const draft = parseNotebookArgs([kind, examples[kind], 'Predict', 'Return']);
    const stem = kind === 'quadratic' ? 'mathematical' : kind;
    const defaultId = newId();
    const base = mathDocument(kind, defaultId);
    assert.equal(base.database, 'kp-' + stem + '-notebook-v1');
    assert.equal(base.recovery, 'kp.' + stem + '-notebook.v1');
    const address = mathDocument(kind, defaultId, draft.id);
    assert.equal(address.database, base.database + ':' + draft.id);
    assert.equal(address.recovery, base.recovery + ':' + draft.id);
    let opened = 0, closed = 0, saved = draft;
    const open: NonNullable<Parameters<typeof restoreMathNotebook>[3]> = async (seed, name, legacy) => {
      opened++;
      assert.deepEqual(seed, draft);
      assert.equal(name, address.database);
      assert.equal(legacy, null);
      return { read: async () => ({ draft: saved, lastValid: draft }), close() { closed++; } };
    };
    const restore = () => restoreMathNotebook(kind, draft, defaultId, open);
    assert.equal(await restore(), address.href);
    saved = { ...draft, revision: draft.revision + 1 };
    await assert.rejects(restore(), /different saved content/);
    await assert.rejects(restoreMathNotebook(kind === 'projection' ? 'matrix' : 'projection', draft, defaultId, open), /Choose an exported/);
    assert.equal(opened, 2);
    assert.equal(closed, opened);
  });
}
