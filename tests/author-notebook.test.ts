import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { parseNotebookArgs, type ExampleKind } from '../scripts/author-notebook.ts';
import { readNotebook } from '../src/fraction-notebook/model.ts';
import { mathDocument, type MathNotebookKind } from '../src/fraction-notebook/math-document.ts';
import { importMathFile, restoreMathNotebook } from '../src/fraction-notebook/math-notebook-import.ts';
import { newId } from '../src/notebook/model.ts';
import { mountReading as projection } from '../src/fraction-notebook/projection-reading.ts';
import { mountReading as composition } from '../src/fraction-notebook/composition-reading.ts';
import { mountReading as matrix } from '../src/fraction-notebook/matrix-reading.ts';
import { mountReading as quadratic } from '../src/fraction-notebook/quadratic-reading.ts';
import { objectReading } from '../src/fraction-notebook/object-reading.ts';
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

for (const kind of ['matrix', 'quadratic', 'projection', 'composition'] as const) {
  const mount = { projection, composition, matrix, quadratic }[kind];
  test(kind + ' reading preserves the complete editor document with its own read-only node views', () => {
    const value = parseNotebookArgs([kind, examples[kind], 'Predict', 'Return']);
    const next = { ...value, revision: value.revision + 1, cells: [...value.cells].reverse() };
    const calls: string[] = [];
    const reading = mount(null, value, () => {}, props => {
      assert.ok(props.state.doc.eq(toProse(value)));
      assert.equal(props.editable?.(props.state), false);
      const family = kind === 'quadratic' ? 'math' : kind;
      assert.deepEqual(Object.keys(props.nodeViews ?? {}), [family + 'Object', 'block']);
      const label = kind === 'quadratic' ? 'Mathematical' : kind.charAt(0).toUpperCase() + kind.slice(1);
      assert.deepEqual(props.attributes, { 'aria-label': label + ' notebook reading' });
      return {
        updateState(state) { assert.ok(state.doc.eq(toProse(next))); calls.push('update'); },
        destroy() { calls.push('destroy'); }
      };
    });
    reading.update(next); reading.dispose(); reading.dispose(); reading.update(value);
    assert.deepEqual(calls, ['update', 'destroy']);
  });
}

test('reading retires removed views before notifications and releases a failing mount', () => {
  const value = parseNotebookArgs(['projection', examples.projection, 'Predict', 'Return']);
  const calls: string[] = [];
  let remove = () => {};
  const mount = objectReading('Projection', (_, owner) => {
    remove = owner.subscribe(() => calls.push('removed'));
    owner.subscribe(() => calls.push('current'));
    return { nodeViews: {}, update() { calls.push('runtime'); }, dispose() { calls.push('release'); } };
  });
  const session = mount(null, value, () => {}, () => ({
    updateState() { calls.push('view'); remove(); }, destroy() { calls.push('destroy'); }
  }));
  session.update(value); session.dispose();
  assert.throws(() => mount(null, value, () => {}, () => { throw new Error('mount failed'); }), /mount failed/);
  assert.deepEqual(calls, ['runtime', 'view', 'current', 'destroy', 'release', 'release']);
});

test('file import only navigates after both save barriers and honors cancellation at each asynchronous boundary', async () => {
  const phases = ['read', 'initial save', 'restore', 'late save', 'navigate'];
  for (const stop of [...phases.slice(0, -1), 'none']) {
    const life = new AbortController(), seen: string[] = [];
    const step = (name: string) => { seen.push(name); if (name === stop) life.abort(); };
    await importMathFile({ size: 2, async text() { step('read'); return '{}'; } }, life.signal, {
      async requireSaved() { step(seen.includes('restore') ? 'late save' : 'initial save'); },
      async restore() { step('restore'); return '/document'; },
      navigate() { step('navigate'); }
    });
    assert.deepEqual(seen, stop === 'none' ? phases : phases.slice(0, phases.indexOf(stop) + 1));
  }
});

test('oversized files are never read and a late write failure prevents navigation', async () => {
  let count = 0;
  const steps = {
    async requireSaved() { if (++count === 2) throw new Error('conflicting edit'); },
    async restore() { return '/document'; },
    navigate() { assert.fail('must stay on the open draft'); }
  };
  const life = new AbortController();
  await assert.rejects(importMathFile({ size: 5_000_001, async text() { assert.fail(); } }, life.signal, steps), /5 MB/);
  await assert.rejects(importMathFile({ size: 2, async text() { return '{}'; } }, life.signal, steps), /conflicting edit/);
  assert.equal(count, 2);
});
