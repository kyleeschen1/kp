import { expect, test, type Page } from '@playwright/test';
import { loadGuide, authorJourney } from '../scripts/author-journey.ts';
import { encounter } from '../content/authoring/journeys/practice/encounters.ts';
import { accumulation } from '../content/authoring/journeys/derivative.ts';
import { readingKind } from '../src/fraction-notebook/journey-evidence.ts';

// Exercise the existing file importer and normal reader. Additional guides
// do not acquire a custom shell or the inverse guide's experimental behavior.
async function openPassage(page: Page, guide: string, id: string) {
  const { route } = await loadGuide(guide);
  const reading = route.flatMap(r => r.detour ? [r, r.detour] : [r]).find(r => r.passage.id === id)!;
  const kind = readingKind(reading);
  const base = '/experiments/fraction-notebook/?notebook=' + kind;
  const href = base + '&document=' + reading.notebook.id;
  const data = await authorJourney([guide, '--notebook', id]);
  await page.goto(base);
  await expect(page.locator('.fn-status')).toHaveAttribute('data-state', 'valid');
  if (await page.locator('.fn-editor').isHidden()) {
    // Reading mode persists in this tab when moving to another document.
    await page.keyboard.press('Control+x');
    await page.keyboard.press('Control+x');
    const picker = page.getByRole('dialog', { name: 'Commands', exact: true });
    await picker.locator('.ProseMirror').fill('notebook.toggle-editing');
    await page.keyboard.press('Enter');
    await expect(picker).toBeHidden();
    await expect(page.locator('.fn-editor')).toBeVisible();
  }
  const start = Date.now();
  await page.getByLabel('Import ' + kind + ' notebook JSON').setInputFiles({
    name: id + '.json', mimeType: 'application/json', buffer: Buffer.from(data)
  });
  await expect(page).toHaveURL(href);
  const selector = '.fn-math-object[data-cell-id="' + reading.evidence.id + '"]';
  await expect(page.locator(selector)).toBeVisible();
  const editorMs = Date.now() - start;
  await page.goto(href + '&reading=1');
  const frame = page.frameLocator('iframe.fn-preview');
  const evidence = frame.locator(selector);
  await expect(evidence).toBeVisible();
  await expect(frame.getByText(reading.question, { exact: true })).toBeVisible();
  await expect(frame.getByText(reading.answer, { exact: true })).toBeVisible();
  await expect(page.locator('.fn-journey')).toHaveCount(0);
  console.log(JSON.stringify({ guide, id, editorMs, importAndReadingMs: Date.now() - start }));
  return evidence;
}

test('the sailmaker uses a plain tangent notebook and the signed linear reference', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const graph = await openPassage(page, 'derivative', 'square-tangent');
  await expect(graph.locator('.fn-math-contact')).toBeVisible();
  await expect(graph).toContainText('slope = 2');
  await graph.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('square-tangent.png') });
  await page.goto(accumulation);
  await expect(page.locator('[data-case]')).toHaveValue('linear');
  await page.getByText('Inspect the exact totals', { exact: true }).click();
  await expect(page.locator('[data-exact=signed]')).toBeVisible();
  await expect(page.locator('[data-exact=signed]')).toHaveText('5/8');
  expect(errors).toEqual([]);
});

test('private attempts reopen after reload, reject a competing refinement and can be forgotten', async ({ page }) => {
  const first = encounter('recovery', 'prediction');
  first.write('uncertainty', 'Private first question');
  first.keep();
  first.help('hint');
  await page.goto('/experiments/math-reference/');
  const path = '/src/fraction-notebook/journey-attempts.ts';
  const entry = first.finish();
  await page.evaluate(async ({ path, entry }) => {
    const owner: typeof import('../src/fraction-notebook/journey-attempts.ts') = await import(path);
    const db = await owner.openAttempts();
    try { await db.append(owner.revisit(JSON.parse(entry)).attempt); } finally { db.close(); }
  }, { path, entry: JSON.stringify(entry) });
  await page.reload();
  const result = await page.evaluate(async ({ path, id }) => {
    const owner: typeof import('../src/fraction-notebook/journey-attempts.ts') = await import(path);
    const a = await owner.openAttempts(), b = await owner.openAttempts();
    try {
      await a.sharpen(id, '', 'How did I know to eliminate y?');
      let refused = false;
      try { await b.sharpen(id, '', 'Stale question'); } catch { refused = true; }
      const { attempt, requestedAfter } = owner.revisit((await b.read())[0]);
      await a.forget(id);
      return { refused, original: attempt.response.uncertainty, revision: attempt.response.revisionQuestion,
        requestedAfter, remaining: (await b.read()).length };
    } finally { a.close(); b.close(); }
  }, { path, id: entry.id });
  expect(result).toEqual({ refused: true, original: 'Private first question', revision: 'How did I know to eliminate y?',
    requestedAfter: ['hint'], remaining: 0 });
});

test('the two-sensor question opens a real column player from a portable matrix notebook', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  const columns = await openPassage(page, 'sensors', 'two-sensors');
  const slider = columns.getByLabel('Animation position', { exact: true });
  await expect(slider).toBeVisible({ timeout: 20000 });
  await expect(columns).toContainText('(3, 3)');
  await slider.fill('0.5');
  await expect(slider).toHaveValue('0.5');
  await columns.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('two-sensors.png') });
  expect(errors).toEqual([]);
});

test('the Jacobian reopens the projected changes at the second anchor in the ordinary reader', async ({ page }) => {
  const columns = await openPassage(page, 'jacobian', 'local-columns');
  await expect(columns).toContainText('(0, 0.5)');
  await expect(columns.getByLabel('Animation position', { exact: true })).toBeVisible();
});

test('the arch question and its contrast show one curve and three forms in the ordinary reader', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const id of ['arch-width', 'other-arch']) {
    const graph = await openPassage(page, 'arch', id);
    await expect(graph.locator('.graph-curve')).toHaveCount(1);
    await expect(graph.locator('[data-form][data-state=available] .katex')).toHaveCount(3);
    await graph.locator('.graph-curve').scrollIntoViewIfNeeded();
    await page.screenshot({ path: info.outputPath(id + '.png') });
  }
  expect(errors).toEqual([]);
});
