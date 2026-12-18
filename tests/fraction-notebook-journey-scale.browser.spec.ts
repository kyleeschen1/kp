import { expect, test, type CDPSession } from '@playwright/test';
import { assembleGuide, lessonPart } from '../src/fraction-notebook/journey-author.ts';
import { publishJourney } from '../src/fraction-notebook/journey-transfer.ts';

function sample(count: number) {
  return publishJourney(assembleGuide({
    id: 'scale', title: 'The effect of changing one input', introduction: 'Which arrow changes?'
  }, Array.from({ length: count }, (_, i) => lessonPart({
    id: 'example-' + i, assumptions: 'Real inputs, standard coordinates.', purpose: 'Read the first column',
    needs: [], teaches: 'first-column-' + i, hint: 'The other weight is zero.',
    model: { kind: 'matrix', view: 'columns', member: 'column.0', values: [1,0,1+i%5,1,1,0] },
    question: 'Trial ' + i + '. In the first column, which entry gives the vertical change?',
    answer: 'The second entry. The result is (1, ' + (1+i%5) + ').'
  }))));
}

// Ask Chromium for actual listeners on long-lived targets. This includes
// registrations outside our code and does not perturb add/remove semantics.
async function listeners(client: CDPSession) {
  const result: string[] = [];
  for (const expression of ['window', 'document']) {
    const { result: target } = await client.send('Runtime.evaluate', { expression });
    const objectId = target.objectId!;
    try {
      const { listeners } = await client.send('DOMDebugger.getEventListeners', { objectId, depth: 1 });
      for (const entry of listeners) result.push(expression + ':' + entry.type + ':' + entry.useCapture);
    } finally { await client.send('Runtime.releaseObject', { objectId }); }
  }
  return result.sort();
}

const paths = {
  viewer: '/src/fraction-notebook/journey-evidence.ts', index: '/src/fraction-notebook/journey-search.ts',
  revision: '/src/fraction-notebook/journey-revision.ts', transfer: '/src/fraction-notebook/journey-transfer.ts',
  matrix: '/src/math-resources/data-api.ts'
};

for (const count of [1,10,100]) test('one active player among ' + count + ' linked sources', async ({ page }) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const data = JSON.stringify(sample(count));
  const client = await page.context().newCDPSession(page);
  await page.goto('/experiments/fraction-notebook/?notebook=matrix&journey=inverse');
  await expect(page.locator('#cancellation')).toBeAttached();
  const subject = await page.evaluateHandle(async ({ paths, data }) => {
    // Start with the real reader styles. No preview, renderer or player is
    // mounted until a question is selected. Exclude dev module fetches for
    // the measurement tools, include the first load of the native player.
    const { exampleIndex }: typeof import('../src/fraction-notebook/journey-search.ts') = await import(paths.index);
    const { reviewRevisions }: typeof import('../src/fraction-notebook/journey-revision.ts') = await import(paths.revision);
    const { openPinned }: typeof import('../src/fraction-notebook/journey-transfer.ts') = await import(paths.transfer);
    const { editMatrixVectorDocument }: typeof import('../src/math-resources/data-api.ts') = await import(paths.matrix);
    const { evidenceOwner }: typeof import('../src/fraction-notebook/journey-evidence.ts') = await import(paths.viewer);
    const now = () => performance.now();
    const since = (start: number) => Math.round((now() - start) * 10) / 10;
    const host = document.createElement('div');
    host.className = 'fn-journey-view';
    document.querySelector('.fn-journey article')!.prepend(host);
    const frame = window.requestAnimationFrame.bind(window);
    const tick = () => new Promise<number>(frame);
    await document.fonts.ready;
    await tick();
    const start = now();
    const { edition: { journey }, route } = openPinned(JSON.parse(data));
    const resolveMs = since(start);
    const build = now(), index = exampleIndex([journey]);
    const indexMs = since(build);
    const hits: number[] = [];
    for (let i = 0; i < 25; i++) {
      const searching = now();
      const hit = index.find('first column vertical');
      hits.push(since(searching));
      if (hit.kind !== 'example') throw new Error('Missing search result.');
    }
    hits.sort((a,b) => a-b);
    const at = Math.floor(route.length/2);
    const locating = now(), revisions = reviewRevisions(journey);
    const prepareEditMs = since(locating);
    const before = route.map(r => revisions.reading(r.passage.id));
    const sheet = route[at]!.notebook;
    const editing = now();
    const changed = revisions.compare({ ...sheet, revision: sheet.revision + 1, matrixResources: [
      editMatrixVectorDocument(sheet.matrixResources![0]!, { kind: 'vector', field: 'x', text: '2' })
    ] });
    const editMs = since(editing);
    const unaffected = route.filter((r,i) => revisions.reading(r.passage.id) === before[i]).length;
    const stats = { count: index.count, bytes: new TextEncoder().encode(data).length, resolveMs, indexMs,
      searchMedianMs: hits[12], searchP95Ms: hits[23], prepareEditMs, editMs, checked: changed.checked,
      refresh: changed.refresh, review: changed.review, unaffected };

    // Disposable page instrumentation. Keep native scheduling and observer
    // callbacks intact. Count allocations still live after release, including
    // the last scheduled frame of an interrupted animation.
    const resize = new Set<ResizeObserver>(), mutations = new Set<MutationObserver>();
    const pending = new Set<number>();
    window.ResizeObserver = class extends ResizeObserver {
      override observe(node: Element, opts?: ResizeObserverOptions) { super.observe(node, opts); resize.add(this); }
      override disconnect() { resize.delete(this); super.disconnect(); }
    };
    window.MutationObserver = class extends MutationObserver {
      override observe(node: Node, opts?: MutationObserverInit) { super.observe(node, opts); mutations.add(this); }
      override disconnect() { mutations.delete(this); super.disconnect(); }
    };
    const cancel = window.cancelAnimationFrame.bind(window);
    window.requestAnimationFrame = cb => {
      const id = frame(t => { pending.delete(id); cb(t); });
      pending.add(id); return id;
    };
    window.cancelAnimationFrame = id => { pending.delete(id); cancel(id); };
    const owner = evidenceOwner();
    const status = () => ({
      players: host.querySelectorAll('.kp-linked-column').length, views: host.querySelectorAll('.ProseMirror').length,
      sliders: host.querySelectorAll('[data-scrub]').length, observers: resize.size + mutations.size, frames: pending.size
    });
    async function open(i: number) {
      const start = now();
      await owner.show(host, route[i]!);
      while (!host.querySelector('[data-source-revision] [data-scrub]')) {
        if (host.dataset['repair'] || now() - start > 20000) throw new Error(host.innerText.slice(-360));
        await tick();
      }
      const control = host.querySelector<HTMLInputElement>('[data-scrub]')!;
      control.value = '0.375';
      control.dispatchEvent(new Event('input'));
      await tick(); await tick();
      if (+control.value !== 0.375 || !control.clientWidth || !host.querySelector('.graph-curve, svg'))
        throw new Error('Not an interactive native player.');
      const readyMs = since(start);
      host.querySelector<HTMLButtonElement>('[data-play]')!.click();
      return { ...status(), readyMs };
    }
    async function release(close: boolean) {
      if (close) owner.dispose(); else owner.release();
      await tick(); await tick();
      return status();
    }
    return { stats, open, release, status };
  }, { paths, data });
  const stats = await subject.evaluate(s => s.stats);
  const none = { players: 0, sliders: 0, views: 0, observers: 0, frames: 0 };
  expect(await subject.evaluate(s => s.status())).toEqual(none);
  const expected = ['example-' + Math.floor(count/2)];
  expect(stats).toMatchObject({ count, checked: expected, refresh: expected, review: expected, unaffected: count - 1 });
  const base = await listeners(client);
  const first = await subject.evaluate(s => s.open(0));
  const active = await listeners(client);
  expect(first).toMatchObject({ players: 1, sliders: 1, views: 1 });
  expect(first.observers).toBeGreaterThan(0);
  expect(active.length).toBeGreaterThan(base.length);
  const replaced = await subject.evaluate((s, last) => s.open(last), count-1);
  expect(replaced).toMatchObject({ players: 1, sliders: 1, views: 1, observers: first.observers });
  expect(await listeners(client)).toEqual(active);
  expect(await subject.evaluate(s => s.release(false))).toEqual(none);
  const after = await listeners(client);
  console.log('scale ' + JSON.stringify({ ...stats, first, replacementMs: replaced.readyMs,
    globalListeners: active.length - base.length, retained: after.length - base.length }));
  expect(after).toEqual(base);
  await subject.evaluate((s, middle) => s.open(middle), Math.floor(count/2));
  expect(await subject.evaluate(s => s.release(true))).toEqual(none);
  expect(await listeners(client)).toEqual(base);
  await subject.dispose();
  await client.detach();
  expect(errors).toEqual([]);
});
