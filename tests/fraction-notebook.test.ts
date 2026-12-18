import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { importFractionReading, readNotebook, proseText } from '../src/fraction-notebook/model.ts';
import { compileFractionNotebook, fractionPreviewPage, projectReading } from '../src/fraction-notebook/compile.ts';
import { compileKpFractionalLinearEquationLesson } from '../src/reader/compiler/fractional-linear-equation-lesson.ts';
import { toProse, fromProse, schema } from '../src/fraction-notebook/editor.ts';
import { fractionAnnotation, fractionV1Fixture } from './fraction-notebook-fixture.ts';
import { metadata } from '../src/fraction-notebook/json.ts';
import { presentInline } from '../src/fraction-notebook/inline-source.ts';
import { createInlinePlugin } from '../src/fraction-notebook/inline-plugin.ts';
import { preparePastedSlice } from '../src/fraction-notebook/clipboard.ts';
import { EditorState, TextSelection } from 'prosemirror-state';
import { history, undo } from 'prosemirror-history';
import { Fragment, Slice } from 'prosemirror-model';
import { migrateV1 } from '../src/fraction-notebook/migration.ts';
import { addBlock, splitContentBlock, titleBlock, nestBlock, outdentBlock, moveBlock, mergeNext, toggleFold, withinStructureLimits } from '../src/fraction-notebook/structure.ts';
import type { Command } from 'prosemirror-state';

const canonical = readFileSync(new URL('../content/authoring/algebra/fractional-linear-reasoning.article.md', import.meta.url), 'utf8');
const seed = () => importFractionReading(canonical).notebook;
test('fraction JSON preserves cell identities and prose through rich editor conversion', () => {
  const notebook = seed();
  assert.deepEqual(fromProse(toProse(notebook), notebook), { ...notebook, revision: 1 });
  assert.deepEqual(readNotebook(JSON.parse(JSON.stringify(notebook))), notebook);
  const { definition } = importFractionReading(canonical);
  assert.equal(compileKpFractionalLinearEquationLesson(projectReading(notebook, definition)).html, compileKpFractionalLinearEquationLesson(canonical).html);
  assert.throws(() => schema.node('doc', null, [schema.node('paragraph')]).check());
});
test('story edits use the existing annotation and fixed operation admission', () => {
  const notebook = seed(), prepared = compileFractionNotebook(notebook, canonical);
  const revised = readNotebook({ ...notebook, cells: notebook.cells.map(cell => cell.type !== 'story' ? cell : {
    ...cell, caption: { ...cell.caption, text: 'Read the entire right side.' },
    source: cell.source.replace('equation.fractional-linear.initial.lhs.plus3', 'equation.fractional-linear.initial.rhs.7')
  }) });
  const next = compileFractionNotebook(revised, canonical);
  assert.equal(next.notes[0]!.notes[0]!.text, 'Read the entire right side.');
  assert.deepEqual(next.beats.map(beat => [beat.id, beat.progressPermille]), prepared.beats.map(beat => [beat.id, beat.progressPermille]));
  const invalid = { ...revised, cells: revised.cells.map(cell => cell.type !== 'story' ? cell : { ...cell, source: cell.source.replace('equation.fractional-linear.initial.rhs.7', 'invented.target') }) };
  assert.throws(() => compileFractionNotebook(invalid, canonical));
  assert.deepEqual(compileFractionNotebook(notebook, canonical), prepared);
});
test('unknown notebook authority, duplicate UUIDs and injected directives cannot enter preview', () => {
  const notebook = seed();
  assert.throws(() => readNotebook({ ...notebook, execute: 'arbitrary()' }));
  assert.throws(() => readNotebook({ ...notebook, cells: [...notebook.cells, notebook.cells[1]] }));
  assert.throws(() => compileFractionNotebook({ ...notebook, cells: notebook.cells.map(cell => cell.type === 'story' ? { ...cell, source: '{"steps":[]}' } : cell) }, canonical));
  assert.throws(() => compileFractionNotebook({ ...notebook, cells: notebook.cells.map((cell, index) => index === 1 ? { ...cell, content: [proseText('```kp-animation-story')] } : cell) }, canonical));
  assert.match(fractionPreviewPage(canonical), /data-kp-fraction-notebook-preview="true"/);
  assert.doesNotMatch(compileKpFractionalLinearEquationLesson(canonical).html, /data-kp-fraction-notebook-preview/);
});
test('v1 migration preserves existing identities, edits and invalid source without mutating input', () => {
  const old = fractionV1Fixture(), original = JSON.stringify(old), migrated = readNotebook(old);
  assert.equal(migrated.schemaVersion, 3); assert.equal(migrated.revision, old.revision);
  assert.deepEqual(readNotebook(old), migrated); assert.equal(JSON.stringify(old), original);
  const header = migrated.cells[0]!; assert.equal(header.type, 'articleHeader');
  if (header.type !== 'articleHeader') throw new Error('Header missing');
  assert.equal(header.title.id, old.cells[0]!.id); assert.equal(header.authors[0]!.name, 'Codex');
  assert.deepEqual(migrated.cells.slice(1).map(c => c.id), old.cells.slice(1).map(c => c.id));
  const originalStory = old.cells.find(cell => 'source' in cell)!;
  assert.equal(compileFractionNotebook(migrated, canonical).notes[0]!.notes[0]!.text, JSON.parse(originalStory.source).steps[0].content);
  const invalid = { ...old, cells: old.cells.map(c => c.type === 'story' ? { ...c, source: '{ unfinished' } : c) };
  assert.equal(readNotebook(invalid).cells.find(c => c.type === 'story')?.source, '{ unfinished');
  assert.throws(() => readNotebook({ ...old, cells: [...old.cells, old.cells[1]] }));
});
test('metadata and phrase annotations survive structured editing while ambiguous identity is rejected', () => {
  const original = seed(), annotationId = '30000000-0000-4000-8000-000000000001';
  const doc = readNotebook({ ...original, cells: original.cells.map((c, index) => index !== 1 ? c : { ...c,
    metadata: { purpose: 'argument', tags: ['reversible'] }, content: [
      { ...proseText('A selected '), annotations: [{ id: annotationId, metadata: { note: 'Keep this relationship.' } }] },
      { ...proseText('phrase'), marks: ['strong'], annotations: [{ id: annotationId, metadata: { note: 'Keep this relationship.' } }] }
    ] }) });
  assert.deepEqual(fromProse(toProse(doc), doc), { ...doc, revision: doc.revision + 1 });
  assert.throws(() => readNotebook({ ...doc, cells: doc.cells.map((c, index) => index !== 1 ? c : { ...c, id: annotationId }) }));
  assert.throws(() => metadata({ bad: Infinity }));
  assert.throws(() => metadata({ get hidden() { throw new Error('Accessed'); } }), /accessors/);
  const header = original.cells[0]!;
  assert.throws(() => readNotebook({ ...original, cells: [{ ...header, authors: [] }, ...original.cells.slice(1)] }));
});
test('inline presentation is checked independently of persistent draft validity', () => {
  const inlineId = '30000000-0000-4000-8000-000000000002', base = seed();
  const make = (source: string) => readNotebook({ ...base, cells: base.cells.map((c, i) => i !== 1 ? c : { ...c,
    content: [proseText('Half is '), { type: 'math', id: inlineId, metadata: { purpose: 'quantity' }, source }, proseText('.')] }) });
  const doc = make('$\\frac{x}{2}$'); assert.deepEqual(fromProse(toProse(doc), doc), { ...doc, revision: 1 });
  assert.doesNotThrow(() => compileFractionNotebook(doc, canonical));
  const invalid = make('$\\frac{$'); assert.throws(() => compileFractionNotebook(invalid, canonical));
  assert.deepEqual(readNotebook(JSON.parse(JSON.stringify(invalid))), invalid);
  assert.equal(presentInline('link', '[Read](/reader/solve-fractional-linear/)').kind, 'link');
  assert.throws(() => presentInline('link', '[Read](javascript:alert(1))'));
  assert.throws(() => presentInline('link', '[Read](//foreign.example/path)'));
  assert.throws(() => presentInline('math', '$$x$$'));
});
test('conversion waits for cursor departure and Undo is not immediately undone by conversion', () => {
  const base = seed(), sentence = 'Half is $x/2$.';
  const doc = toProse(readNotebook({ ...base, cells: base.cells.map((c, i) => i !== 1 ? c : { ...c, content: [proseText(sentence)] }) }));
  let start = 0; doc.descendants((n, pos) => { if (n.isText && n.text === sentence) start = pos; });
  let state = EditorState.create({ doc, selection: TextSelection.create(doc, start + 10), plugins: [history(), createInlinePlugin()] });
  state = state.applyTransaction(state.tr.setSelection(TextSelection.create(state.doc, start + 11))).state;
  assert.equal(state.doc.child(1).child(0).childCount, 1);
  state = state.applyTransaction(state.tr.setSelection(TextSelection.create(state.doc, start + sentence.length))).state;
  assert.equal(state.doc.child(1).child(0).child(1).type.name, 'math');
  assert.ok(undo(state, tr => { state = state.applyTransaction(tr).state; }));
  assert.equal(state.doc.child(1).child(0).childCount, 1);
  state = state.applyTransaction(state.tr.setSelection(TextSelection.create(state.doc, start))).state;
  assert.equal(state.doc.child(1).textContent, sentence); assert.equal(state.doc.child(1).child(0).childCount, 1);
});
test('clipboard copies allocate new object and phrase identities without changing originals', () => {
  const base = seed(), id = '30000000-0000-4000-8000-000000000003', annotationId = '30000000-0000-4000-8000-000000000004';
  const doc = toProse(readNotebook({ ...base, cells: base.cells.map((c, i) => i !== 1 ? c : { ...c,
    content: [{ ...proseText('Compare '), annotations: [{ id: annotationId, metadata: { note: 'reference' } }] }, { type: 'math', id, metadata: { note: 'quantity' }, source: '$x$' }] }) }));
  const original = doc.child(1), copy = preparePastedSlice(doc, new Slice(Fragment.from(original), 0, 0)).content.firstChild!;
  assert.notEqual(copy.attrs['id'], original.attrs['id']); assert.notEqual(copy.child(0).child(1).attrs['id'], id);
  assert.notEqual(copy.child(0).child(0).marks[0]!.attrs['id'], annotationId);
  assert.deepEqual(copy.child(0).child(1).attrs['metadata'], { note: 'quantity' });
  assert.equal(original.child(0).child(1).attrs['id'], id);
});

test('v2 migration retains every identity and permits content-only documents without article fields', () => {
  const legacy = migrateV1(fractionV1Fixture()), bytes = JSON.stringify(legacy), migrated = readNotebook(legacy);
  assert.equal(JSON.stringify(legacy), bytes); assert.equal(migrated.schemaVersion, 3);
  const block = migrated.cells.find(c => c.type === 'block')!;
  const contentOnly = readNotebook({ ...migrated, cells: [block] });
  assert.deepEqual(fromProse(toProse(contentOnly), contentOnly).cells, [block]);
  assert.throws(() => compileFractionNotebook(contentOnly, canonical), /requires its animation/);
});

test('nested titles, metadata, inline objects and child presentation round trip without identity loss', () => {
  const base = seed(), blocks = base.cells.filter(c => c.type === 'block');
  const parent = { ...blocks[0]!, title: { id: crypto.randomUUID(), metadata: { purpose: 'heading' }, type: 'title', content: [proseText('A reusable section')] },
    children: [blocks[1]], layout: 'numbered', folded: true };
  const doc = readNotebook({ ...base, cells: [parent] });
  assert.deepEqual(fromProse(toProse(doc), doc), { ...doc, revision: doc.revision + 1 });
  assert.throws(() => readNotebook({ ...base, cells: [parent, blocks[1]] }), /UUID/);
  let nested: unknown = blocks[0];
  for (let depth = 0; depth < 9; depth++) nested = { ...blocks[0], id: crypto.randomUUID(), children: [nested] };
  assert.throws(() => readNotebook({ ...base, cells: [nested] }), /eight nesting/);
});

test('nested copies reidentify the whole subtree; cut-paste retains identity and structural limits fail closed', () => {
  const base = seed(), blocks = base.cells.filter(c => c.type === 'block');
  const notebook = readNotebook({ ...base, cells: [{ ...blocks[0], children: [blocks[1]], title: {
    id: crypto.randomUUID(), type: 'title', metadata: { purpose: 'section' }, content: [proseText('Section')]
  } }] });
  const doc = toProse(notebook), slice = new Slice(doc.content, 0, 0);
  const ids = (node: typeof doc) => { const result: string[] = []; node.descendants(child => { if (child.attrs['id']) result.push(child.attrs['id']); }); return result; };
  const copy = doc.copy(preparePastedSlice(doc, slice).content);
  assert.equal(ids(copy).length, ids(doc).length);
  assert.equal(ids(copy).some(id => ids(doc).includes(id)), false);
  assert.equal(copy.textContent, doc.textContent);
  assert.deepEqual(copy.firstChild!.firstChild!.attrs['metadata'], { purpose: 'section' });
  assert.deepEqual(preparePastedSlice(schema.node('doc'), slice).toJSON(), slice.toJSON());
  let child = schema.node('block', { id: crypto.randomUUID() }, [schema.node('paragraph')]);
  for (let depth = 1; depth < 8; depth++) child = schema.node('block', { id: crypto.randomUUID() }, [schema.node('paragraph'), child]);
  assert.equal(withinStructureLimits(schema.node('doc', null, [child])), true);
  const excessive = schema.node('doc', null, [schema.node('block', null, [schema.node('paragraph'), child])]);
  assert.equal(withinStructureLimits(excessive), false);
  const flat = Array.from({ length: 200 }, () => schema.node('block', null, [schema.node('paragraph')]));
  assert.equal(withinStructureLimits(schema.node('doc', null, flat)), true);
  assert.equal(withinStructureLimits(schema.node('doc', null, [...flat, doc.firstChild!])), false);
});

test('structural moves, nesting and folding are reversible and retain subtree IDs', () => {
  const base = seed(), blocks = base.cells.filter(c => c.type === 'block');
  const notebook = readNotebook({ ...base, cells: blocks.slice(0, 3) });
  const doc = toProse(notebook);
  let state = EditorState.create({ doc, plugins: [history()], selection: TextSelection.create(doc, doc.child(0).nodeSize + 2) });
  const run = (command: Command) => { assert.equal(command(state, tr => { state = state.applyTransaction(tr).state; }), true); state.doc.check(); fromProse(state.doc, notebook); };
  const id = state.doc.child(1).attrs['id'];
  run(nestBlock); assert.equal(state.doc.childCount, 2); assert.equal(state.doc.child(0).lastChild!.attrs['id'], id);
  run(outdentBlock); assert.equal(state.doc.child(1).attrs['id'], id);
  run(moveBlock(1)); assert.equal(state.doc.child(2).attrs['id'], id);
  run(undo); assert.equal(state.doc.child(1).attrs['id'], id);
  run(toggleFold); assert.equal(state.doc.child(1).attrs['folded'], true);
  run(undo); assert.equal(state.doc.child(1).attrs['folded'], false);
});

test('split and merge preserve inline content and protect second titles and metadata', () => {
  const base = seed(), first = base.cells.find(c => c.type === 'block')!;
  const notebook = readNotebook({ ...base, cells: [{ ...first, content: [proseText('Left right')] }] });
  const doc = toProse(notebook);
  let state = EditorState.create({ doc, selection: TextSelection.create(doc, 6), plugins: [history()] });
  const run = (command: Command) => command(state, tr => { state = state.applyTransaction(tr).state; });
  assert.equal(run(splitContentBlock), true);
  assert.equal(state.doc.child(0).attrs['id'], first.id); assert.notEqual(state.doc.child(1).attrs['id'], first.id);
  assert.equal(state.doc.textContent, 'Left right');
  run(titleBlock);
  state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 2)));
  assert.equal(run(mergeNext), false);
  run(undo); state = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 2)));
  assert.equal(run(mergeNext), true); assert.equal(state.doc.childCount, 1);
  assert.equal(state.doc.textContent, 'Left right');
  assert.equal(state.doc.child(0).attrs['id'], first.id);
  assert.equal(run(addBlock), true); assert.equal(state.doc.childCount, 2);
});

test('the source editing fixture changes the intended moment and invalidates only its focus', () => {
  const notebook = seed();
  const compile = (invalid: boolean) => {
    const { source } = fractionAnnotation(canonical, 'Test the intended step.', invalid);
    return compileFractionNotebook({ ...notebook, cells: notebook.cells.map(cell =>
      cell.type === 'story' ? { ...cell, source } : cell) }, canonical);
  };
  const before = compileFractionNotebook(notebook, canonical), after = compile(false);
  assert.deepEqual(after.beats, before.beats.map(beat => beat.id === 'equation.fractional-linear.right-simplified'
    ? { ...beat, content: 'Test the intended step.' } : beat));
  assert.throws(() => compile(true), /focus|target|reference/i);
});
