import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { history, redo, undo, undoDepth } from 'prosemirror-history';
import { EditorState, type Transaction } from 'prosemirror-state';
import { applyNotebookEdit, notebookIdentities, toProse } from '../src/fraction-notebook/editor.ts';
import { importFractionReading, readNotebook, type FractionNotebook } from '../src/fraction-notebook/model.ts';
import { createDraftWriter, notebookTab, readStoredDraft } from '../src/fraction-notebook/storage.ts';
import { emptyBlock, withinStructureLimits } from '../src/fraction-notebook/structure.ts';

const read = (name: string) => readFileSync(new URL('../content/' + name, import.meta.url), 'utf8');
const fraction = importFractionReading(read('authoring/algebra/fractional-linear-reasoning.article.md')).notebook;
const matrix = readNotebook(JSON.parse(read('notebooks/matrix-object-exemplar.json')));
const block = () => ({ type: 'block', id: crypto.randomUUID(), kind: 'paragraph', metadata: {},
  layout: 'flow', folded: false, title: null, children: [], content: [] });
const stateOf = (doc: FractionNotebook) => EditorState.create({ doc: toProse(doc), plugins: [notebookIdentities, history()] });

test('each notebook permits exactly 200 persisted cells, regardless of the hidden resource store', () => {
  for (const base of [fraction, matrix, ...['math', 'projection', 'composition'].map(name =>
    readNotebook(JSON.parse(read('notebooks/' + name + '-object-exemplar.json'))))]) {
    const cells = [...base.cells, ...Array.from({ length: 199 - base.cells.length }, block)];
    const basis = readNotebook({ ...base, cells }), state = stateOf(basis);
    const added = applyNotebookEdit(state, state.tr.insert(state.doc.content.size, emptyBlock()), basis);
    assert.equal(added.kind, 'edited');
    assert.equal(added.draft.cells.length, 200);
    const full = added.state;
    assert.ok(withinStructureLimits(full.doc));
    const edited = applyNotebookEdit(full, full.tr.insertText('A', full.doc.content.size - 2), added.draft);
    assert.equal(edited.kind, 'edited');
    assert.deepEqual(toProse(readNotebook(JSON.parse(JSON.stringify(edited.draft)))).toJSON(), edited.state.doc.toJSON());
    const extra = full.tr.insert(full.doc.content.size, emptyBlock());
    assert.equal(withinStructureLimits(extra.doc), false);
    assert.equal(applyNotebookEdit(full, extra, added.draft).kind, 'rejected');
    assert.throws(() => readNotebook({ ...base, cells: [...cells, block(), block()] }));
  }
});

test('a rejected edit leaves displayed prose, history, revision and export on the last admitted change', () => {
  const basis = readNotebook({ ...matrix, cells: [block()] }), state = stateOf(basis);
  const text = 'a'.repeat(30_000);
  const accepted = applyNotebookEdit(state, state.tr.insertText(text, state.doc.content.size - 2), basis);
  assert.equal(accepted.kind, 'edited');
  const full = accepted.state;
  const overflow = full.tr.insertText('!', full.doc.content.size - 2);
  assert.ok(withinStructureLimits(overflow.doc));
  const rejected = applyNotebookEdit(full, overflow, accepted.draft);
  assert.equal(rejected.kind, 'rejected');
  assert.match(rejected.message, /30000/);
  assert.equal(full.doc.textContent, text);
  assert.equal(undoDepth(full), 1);
  assert.equal(accepted.draft.revision, basis.revision + 1);
  assert.equal(toProse(readNotebook(JSON.parse(JSON.stringify(accepted.draft)))).textContent, text);
  let current = full, draft = accepted.draft;
  const dispatch = (tr: Transaction) => {
    const edit = applyNotebookEdit(current, tr, draft);
    assert.equal(edit.kind, 'edited');
    current = edit.state; draft = edit.draft;
  };
  assert.ok(undo(current, dispatch)); assert.equal(current.doc.textContent, '');
  assert.ok(redo(current, dispatch)); assert.equal(current.doc.textContent, text);
  assert.equal(draft.revision, basis.revision + 3);
  assert.equal(applyNotebookEdit(current, current.tr.setMeta('mode', 'normal'), draft).kind, 'unchanged');
});

test('the final appended identity repair precedes conversion, and invalid metadata stays out of history', () => {
  const basis = readNotebook({ ...matrix, cells: [block()] }), state = stateOf(basis);
  const next = applyNotebookEdit(state, state.tr.insert(state.doc.content.size, state.doc.lastChild!), basis);
  assert.equal(next.kind, 'edited');
  assert.equal(next.transactions.length, 2);
  assert.notEqual(next.draft.cells[0]!.id, next.draft.cells[1]!.id);
  const bad = state.tr.setNodeAttribute(state.doc.firstChild!.nodeSize, 'metadata', { note: 'a'.repeat(8001) });
  assert.equal(applyNotebookEdit(state, bad, basis).kind, 'rejected');
  assert.equal(undoDepth(state), 0);
});

test('a broken animation specification remains editable and recoverable until it exceeds the storage limit', () => {
  const state = stateOf(fraction);
  let pos = -1;
  state.doc.descendants((node, start) => { if (node.type.name === 'specification') pos = start; });
  assert.ok(pos >= 0);
  const change = (source: string) => state.tr.insertText(source, pos + 1, pos + state.doc.nodeAt(pos)!.nodeSize - 1);
  const partial = applyNotebookEdit(state, change('{'), fraction);
  assert.equal(partial.kind, 'edited');
  assert.equal(toProse(readNotebook(partial.draft)).nodeAt(pos)?.textContent, '{');
  assert.equal(applyNotebookEdit(state, change('a'.repeat(100_000)), fraction).kind, 'edited');
  assert.equal(applyNotebookEdit(state, change('a'.repeat(100_001)), fraction).kind, 'rejected');
});

test('a title edit and an author credit use their own persisted text limits', () => {
  const state = stateOf(fraction);
  for (const [name, limit] of [['title', 30_000], ['authorCredit', 300]] as const) {
    let pos = -1;
    state.doc.descendants((node, start) => { if (node.type.name === name) pos = start; });
    assert.ok(pos >= 0);
    const replace = (size: number) => state.tr.insertText('x'.repeat(size), pos + 1, pos + state.doc.nodeAt(pos)!.nodeSize - 1);
    assert.equal(applyNotebookEdit(state, replace(limit), fraction).kind, 'edited');
    assert.equal(applyNotebookEdit(state, replace(limit + 1), fraction).kind, 'rejected');
  }
});

const nextDraft = (revision: number) => readNotebook({ ...matrix, revision });
function recoveryLog() {
  const log: Array<number | 'clear'> = [];
  return { log, retain(draft: FractionNotebook) { log.push(draft.revision); }, clear() { log.push('clear'); } };
}

test('save and close waits for later edits and an old completion cannot clear newer recovery', async () => {
  const recovery = recoveryLog();
  let finishFirst!: () => void, finishLast!: () => void;
  const first = new Promise<void>(resolve => { finishFirst = resolve; });
  const last = new Promise<void>(resolve => { finishLast = resolve; });
  const revisions: number[] = [];
  const writer = createDraftWriter({ save: (basis, draft) => {
    assert.equal(draft.revision, basis + 1); revisions.push(draft.revision);
    return basis ? last : first;
  } }, recovery, undefined, assert.fail);
  writer.enqueue(0, nextDraft(1));
  let closed = false;
  const closing = writer.requireSaved().then(() => { closed = true; });
  const earlier = writer.pending;
  writer.enqueue(1, nextDraft(2));
  finishFirst(); await earlier; await Promise.resolve();
  assert.deepEqual(revisions, [1, 2]); assert.equal(closed, false);
  assert.deepEqual(recovery.log, [1, 2]);
  finishLast(); await closing; assert.ok(closed);
  assert.deepEqual(recovery.log, [1, 2, 'clear']);
});

test('a newer failed write blocks close and leaves the latest recovery draft available', async () => {
  for (const reason of ['Another tab changed the saved notebook', 'Quota exceeded']) {
    const recovery = recoveryLog(), reports: string[] = [];
    const writer = createDraftWriter({ async save(basis) { if (basis === 1) throw new Error(reason); } },
      recovery, undefined, message => reports.push(message));
    writer.enqueue(0, nextDraft(1));
    const closing = writer.requireSaved();
    writer.enqueue(1, nextDraft(2));
    await assert.rejects(closing, new RegExp(reason));
    writer.enqueue(2, nextDraft(3));
    await assert.rejects(writer.requireSaved(), new RegExp(reason));
    assert.deepEqual(recovery.log, [1, 2, 3]); assert.equal(reports.length, 1);
  }
});

test('session quota still allows durable saving, while a recovered conflict cannot overwrite another tab', async () => {
  let saved = 0;
  const store = { async save() { saved++; } };
  const writer = createDraftWriter(store, { retain() { throw new Error('full'); }, clear() {} }, undefined, assert.fail);
  writer.enqueue(0, nextDraft(1)); await writer.requireSaved(); assert.equal(saved, 1);
  const recovery = recoveryLog();
  const conflict = createDraftWriter(store, recovery, 'Recovered a separate unsaved draft', assert.fail);
  conflict.enqueue(1, nextDraft(2)); await assert.rejects(conflict.requireSaved(), /Recovered/);
  assert.equal(saved, 1); assert.deepEqual(recovery.log, [2]);
});

function recoveryTab() {
  const values = new Map<string, string>();
  const tab = notebookTab(() => ({
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value); },
    removeItem: key => { values.delete(key); }
  }));
  return { values, tab };
}

test('opening damaged or foreign recovery never grants permission to replace it', async () => {
  for (const raw of ['', '{', JSON.stringify(matrix)]) {
    const { values, tab } = recoveryTab();
    values.set('draft', raw);
    const session = tab.recover('draft', fraction);
    assert.equal(session.draft, fraction);
    assert.match(session.error!, /Saved content has not been overwritten/);
    const writer = createDraftWriter({ async save() { assert.fail(); } }, session, session.error, assert.fail);
    writer.enqueue(0, { ...fraction, revision: 1 });
    await assert.rejects(writer.requireSaved(), /Recovery preserved/);
    session.clear();
    assert.equal(values.get('draft'), raw);
  }
});

test('a readable draft survives quota and database failures, including legacy recovery', async () => {
  const original = { ...fraction, revision: 3 }, raw = JSON.stringify(original);
  for (const key of ['current', 'legacy']) {
    let writes = 0;
    const tab = notebookTab(() => ({
      getItem: name => name === key ? raw : null,
      setItem() { writes++; throw new Error('quota'); },
      removeItem() { assert.fail(); }
    }));
    const session = tab.recover('current', fraction, ['legacy'], 'database offline');
    assert.deepEqual(session.draft, original);
    assert.match(session.error!, /Recovered a separate unsaved draft.*database offline/);
    assert.equal(writes, 0);
    const writer = createDraftWriter(undefined, session, session.error, assert.fail);
    writer.enqueue(3, { ...fraction, revision: 4 });
    await assert.rejects(writer.requireSaved(), /database offline/);
    assert.equal(writes, 1);
    assert.deepEqual(tab.recover('current', fraction, ['legacy']).draft, original);
  }
});

test('unavailable tab preferences or failed cleanup do not disable durable writes', async () => {
  for (const denied of [true, false]) {
    const tab = notebookTab(() => {
      if (denied) throw new Error('blocked');
      return { getItem: () => JSON.stringify(fraction), setItem() {}, removeItem() { throw new Error('blocked'); } };
    });
    tab.remember('header', 'true');
    if (denied) assert.equal(tab.preference('header'), null);
    const session = tab.recover('current', fraction);
    let saved = 0;
    const writer = createDraftWriter({ async save() { saved++; } }, session, session.error, assert.fail);
    writer.enqueue(0, { ...fraction, revision: 1 });
    await writer.requireSaved();
    assert.equal(saved, 1);
  }
});

test('only the observed recovery can be cleared or replaced', () => {
  const { values, tab } = recoveryTab();
  values.set('old', JSON.stringify({ ...fraction, revision: 1 }));
  const session = tab.recover('current', fraction, ['old']);
  session.retain({ ...fraction, revision: 2 });
  assert.equal(values.has('old'), false);
  assert.equal(tab.recover('current', fraction).draft.revision, 2);
  values.set('current', 'another owner');
  session.clear();
  session.retain({ ...fraction, revision: 3 });
  assert.equal(values.get('current'), 'another owner');
});

test('the durable record must belong to the selected notebook before seeding or rewriting it', () => {
  const pair = { draft: matrix, lastValid: matrix };
  assert.deepEqual(readStoredDraft(pair, matrix.id), pair);
  assert.throws(() => readStoredDraft(pair, fraction.id), /different notebook/);
  assert.throws(() => readStoredDraft({ ...pair, lastValid: fraction }, matrix.id), /Stored preview/);
});
