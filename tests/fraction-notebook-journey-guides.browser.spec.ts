import { expect, test, type Page } from '@playwright/test';
import { loadGuide, authorJourney } from '../scripts/author-journey.ts';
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
  await expect(page.locator('[data-exact=signed]')).toHaveText('5/8');
  expect(errors).toEqual([]);
});
