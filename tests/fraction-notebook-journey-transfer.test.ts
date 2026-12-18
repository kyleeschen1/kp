import assert from 'node:assert/strict';
import test from 'node:test';
import { inverse } from '../content/authoring/journeys/inverse.ts';
import { authorJourney } from '../scripts/author-journey.ts';
import { newId } from '../src/notebook/model.ts';
import { pinMember } from '../src/fraction-notebook/journey-address.ts';
import { readNotebook } from '../src/fraction-notebook/model.ts';
import { resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { inverseCandidate, openPinned, preparePublication, publishJourney, readPinned, type PinnedJourney } from '../src/fraction-notebook/journey-transfer.ts';
import { installPinned, loadPinned } from '../src/fraction-notebook/journey-store.ts';

const snapshot = publishJourney(inverse);

test('reuse checked readings within one operation only and never trust readings supplied with a file', () => {
  const expected = resolveJourney(inverse).route;
  for (const { edition, route } of [preparePublication(inverse), openPinned(snapshot)]) {
    assert.deepEqual(edition, snapshot);
    assert.deepEqual(route, expected);
    for (const part of route.flatMap(p => p.detour ? [p, p.detour] : [p])) {
      assert.ok(edition.journey.notebooks.includes(part.notebook));
      assert.ok(edition.journey.guide.passages.includes(part.passage));
    }
    assert.throws(() => openPinned({ ...edition, route }), { code: 'invalid-transfer' });
    assert.throws(() => openPinned({ ...edition, digest: '0'.repeat(64) }), { code: 'invalid-transfer' });
  }
});

test('a public file round trips all source pins without chat, private sessions or writable links', async () => {
  const file = await authorJourney(['inverse', '--export']);
  assert.deepEqual(readPinned(JSON.parse(file)), snapshot);
  assert.deepEqual(inverseCandidate(snapshot.journey).route, resolveJourney(inverse).route);
  assert.doesNotMatch(file, /"attempts"|"prediction"|"assistance"|"session"|"chat"|"matrixNotes"|"matrixBindings"/);
  assert.throws(() => readPinned({ ...snapshot, attempts: ['private'] }), { code: 'invalid-transfer' });
  assert.throws(() => readPinned({ ...snapshot, digest: '0'.repeat(64) }), { code: 'invalid-transfer' });
  assert.throws(() => readPinned({ ...snapshot, journey: { ...inverse, guide: { ...inverse.guide, title: 'Forged' } } }),
    { code: 'invalid-transfer' });
  assert.throws(() => readPinned({ ...snapshot, journey: { ...inverse, notebooks: inverse.notebooks.slice(1) } }),
    { code: 'missing-source' });
});

test('even correctly pinned metadata, annotations, private paragraphs and unreferenced resources cannot escape', () => {
  const doc = inverse.notebooks[0]!, p = inverse.guide.passages[0]!;
  const question = doc.cells[0]!;
  assert.ok(question.type === 'block');
  const extra = { ...question, id: newId() };
  for (const raw of [
    { ...doc, cells: [{ ...question, metadata: { private: 'notes' } }, ...doc.cells.slice(1)] },
    { ...doc, cells: [{ ...question, content: [{ type: 'text', text: 'Why?', marks: [],
      annotations: [{ id: newId(), metadata: { message: 'unpublished' } }] }] }, ...doc.cells.slice(1)] },
    { ...doc, cells: [...doc.cells, extra] },
    { ...doc, matrixResources: [...doc.matrixResources!, ...inverse.notebooks[1]!.matrixResources!] }
  ]) {
    const dirty = readNotebook(raw);
    const at = pinMember(dirty, p.at.nodeId, p.at.member);
    const guide = { ...inverse.guide, passages: [{ ...p, at }, ...inverse.guide.passages.slice(1)] };
    const changed = { guide, notebooks: [dirty, ...inverse.notebooks.slice(1)] };
    assert.doesNotThrow(() => resolveJourney(changed));
    assert.throws(() => publishJourney(changed), { code: 'private-source' });
  }
});

test('a repeated import is idempotent, a conflicting store cannot be overwritten and two editions have distinct links', async () => {
  let saved: PinnedJourney | null = null, closed = 0;
  const open = async () => ({
    read: async () => saved, close() { closed++; },
    change: async (fn: (old: PinnedJourney | null) => PinnedJourney | null) => { saved = fn(saved); }
  });
  const signal = new AbortController().signal;
  const original = await installPinned(snapshot, signal, open);
  assert.equal(await installPinned(snapshot, signal, open), original);
  const revised = publishJourney({ ...inverse, guide: { ...inverse.guide, title: 'New edition' } });
  assert.notEqual(revised.digest, snapshot.digest);
  await assert.rejects(installPinned(revised, signal, open), { code: 'source-conflict' });
  assert.deepEqual(await loadPinned(snapshot.digest, open), inverse);
  await assert.rejects(loadPinned(revised.digest, open), { code: 'missing-source' });
  assert.equal(closed, 5);
});

test('an interruption before or inside an atomic change leaves no half-installed guide', async () => {
  for (const cancel of ['before', 'open', 'change', 'committed']) {
    const controller = new AbortController();
    let saved: PinnedJourney | null = null, closed = 0;
    if (cancel === 'before') controller.abort();
    const open = async () => {
      if (cancel === 'open') controller.abort();
      return { read: async () => saved, close() { closed++; },
        async change(fn: (old: PinnedJourney | null) => PinnedJourney | null) {
          if (cancel === 'change') controller.abort();
          saved = fn(saved);
          if (cancel === 'committed') controller.abort();
        } };
    };
    await assert.rejects(installPinned(snapshot, controller.signal, open), { name: 'AbortError' });
    assert.deepEqual(saved, cancel === 'committed' ? snapshot : null);
    assert.equal(closed, cancel === 'before' ? 0 : 1);
  }
});
