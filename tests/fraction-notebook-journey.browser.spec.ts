import { test, expect, type Page } from '@playwright/test';
import { inverse } from '../content/authoring/journeys/inverse.ts';
import { publishJourney } from '../src/fraction-notebook/journey-transfer.ts';

const url = '/experiments/fraction-notebook/?notebook=matrix';
const candidate = url + '&journey=inverse';

test('a prediction survives the algebra detour, reload, Back and interruption at the same column', async ({ page, context: context }, info) => {
  test.setTimeout(75000);
  const errors: string[] = [], paths = new Set<string>();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => paths.add(new URL(request.url()).pathname));
  await page.goto(candidate);
  const main = page.locator('.fn-journey').first();
  const anchor = page.locator('#cancellation');
  const note = anchor.locator('.fn-journey-note');
  const away = anchor.getByRole('button', { name: 'How do we get the input back?' });
  const back = page.getByRole('button', { name: 'Return to the columns' });
  const slider = page.getByLabel('Animation position', { exact: true });
  await expect(page.getByRole('heading', { level: 1 })).toContainText('matrices');
  await expect(page.locator('.fn-math-object')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: info.outputPath('opening.png') });
  await page.getByRole('link', { name: 'Go to the column question' }).click();
  await anchor.getByText('Keep a prediction or question', { exact: true }).click();
  await note.getByRole('combobox').selectOption('column.0');
  await note.getByLabel('What do you expect?').fill('A private guess about x');
  await note.getByLabel('What are you unsure about?').fill('Was x erased?');
  await note.getByRole('button', { name: 'Keep this first thought' }).click();
  await anchor.getByText('Follow the columns', { exact: true }).click();
  await expect(slider).toBeVisible({ timeout: 20000 });
  const source = await anchor.locator('[data-source-revision]').getAttribute('data-source-revision');
  expect(source).toBeTruthy();
  await slider.fill('0.375');
  await expect(slider).toHaveValue('0.375');
  await away.scrollIntoViewIfNeeded();
  const place = () => main.evaluate(el => ({ top: el.scrollTop, height: el.scrollHeight, viewport: el.clientHeight,
    first: el.querySelector('#cancellation')?.getBoundingClientRect().top, button: el.querySelector('#cancellation > button')?.getBoundingClientRect().top,
    column: el.querySelector('#cancellation .fn-journey-view')?.getBoundingClientRect().height, state: history.state }));
  const before = await place(), top = before.top;
  await away.click();
  await expect(back).toBeVisible();
  await expect(page.locator('.fn-math-equation').last()).toBeVisible();
  await expect(slider).toHaveCount(0);
  await expect(page).toHaveURL(/#cancellation\/solve$/);
  expect(await page.evaluate(() => JSON.stringify([history.state, location.href]))).not.toMatch(/private guess|Was x erased/);
  const historyInfo = () => page.evaluate(() => ({ hash: location.hash, length: history.length, state: history.state,
    view: document.querySelector('.fn-journey:not([hidden]) h1')?.textContent }));
  const atDetour = await historyInfo();
  // Exercise the actual document reload. Firefox's automation reload can
  // instead create a fresh entry with no state, covered by the new-tab case.

  await Promise.all([page.waitForEvent('domcontentloaded'), page.evaluate(() => location.reload())]);
  await expect(back).toBeVisible();
  const from = await historyInfo();
  await page.goBack();
  await expect.poll(historyInfo, { message: JSON.stringify({ atDetour, from, errors }) }).toMatchObject({ hash: '#cancellation', view: 'Why don’t some matrices have inverses?' });
  await expect(slider).toHaveValue('0.375', { timeout: 20000 });
  expect(await anchor.locator('[data-source-revision]').getAttribute('data-source-revision')).toBe(source);
  const after = await place();
  expect(Math.abs(after.top - top), JSON.stringify({ before, after })).toBeLessThanOrEqual(3);
  await expect(note.getByRole('combobox')).toHaveValue('column.0');
  await expect(note.getByLabel('What do you expect?')).toHaveValue('A private guess about x');
  await expect(note.getByLabel('What are you unsure about?')).toHaveValue('Was x erased?');
  await expect(note.getByLabel('What do you expect?')).not.toBeEditable();
  await note.getByLabel('What would you ask now?').fill('How could I separate the two coordinates?');
  await page.goForward(); await expect(back).toBeVisible();
  await back.click();
  await expect(slider).toHaveValue('0.375');
  await expect(page.locator('.fn-math-object')).toHaveCount(1);
  await slider.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath('return.png') });
  // Leave again while the native module is still loading after a cold reload.
  let resume!: () => void;
  const gate = new Promise<void>(resolve => { resume = resolve; });
  await page.route('**/matrix-reading.ts*', async request => { await gate; await request.continue(); });
  try {
    await Promise.all([page.waitForEvent('domcontentloaded'), page.evaluate(() => location.reload())]);
    await away.click();
    await expect(back).toBeVisible();
  } finally { resume(); await page.unrouteAll({ behavior: 'wait' }); }
  await expect(page.locator('.fn-math-object')).toHaveCount(1);
  await expect(slider).toHaveCount(0);
  await back.click();
  await expect(slider).toHaveValue('0.375');
  await expect(note.getByLabel('What would you ask now?')).toHaveValue('How could I separate the two coordinates?');
  expect([...paths].filter(p => /\/(editor-chat|fraction-notebook\/(editor|app)\.ts|fraction-notebook\/(quadratic|composition|projection)-reading\.ts)/.test(p))).toEqual([]);
  await away.click(); await expect(back).toBeVisible();
  const destination = page.url();
  await page.close();
  const next = await context.newPage();
  await next.goto(destination);
  await next.getByText('The question you came from', { exact: true }).click();
  await expect(next.getByText('Selected part · First column', { exact: true })).toBeVisible();
  await expect(next.getByText(/You wondered/)).toContainText('Was x erased?');
  await next.screenshot({ path: info.outputPath('algebra.png') });
  await next.getByRole('button', { name: 'Return to the columns' }).click();
  await expect(next.getByLabel('Animation position', { exact: true })).toHaveValue('0.375', { timeout: 20000 });
  await expect(next.getByLabel('What do you expect?')).toHaveValue('A private guess about x');
  expect(errors).toEqual([]);
});

test('pointing before finding words survives a detour without inventing a prediction', async ({ page }) => {
  await page.goto(candidate + '#cancellation');
  const anchor = page.locator('#cancellation');
  await anchor.getByText('Keep a prediction or question', { exact: true }).click();
  await anchor.getByRole('combobox').selectOption('column.0');
  await anchor.getByRole('button', { name: 'How do we get the input back?' }).click();
  await expect(page).toHaveURL(/#cancellation\/solve$/);
  await page.reload();
  await page.getByText('The question you came from', { exact: true }).click();
  await expect(page.getByText('Selected part · First column', { exact: true })).toBeVisible();
  await expect(page.getByText(/You expected|You wondered/)).toHaveCount(0);
  await page.getByRole('button', { name: 'Return to the columns' }).click();
  await expect(anchor.getByRole('combobox')).toHaveValue('column.0');
  await expect(anchor.getByLabel('What do you expect?')).toBeEditable();
  await expect(anchor.getByLabel('What are you unsure about?')).toHaveValue('');
});

test('opening an algebra link directly keeps the explanation accessible and the normal notebook still opens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.goto(candidate + '#cancellation/solve');
  await page.getByRole('button', { name: 'Return to the columns' }).click();
  await expect(page.locator('#cancellation h2')).toBeInViewport();
  await page.locator('#cancellation').getByText('Show the reasoning', { exact: true }).click();
  await expect(page.getByText(/They cancel for this input/)).toBeVisible();
  expect(await page.locator('.fn-journey').first().evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  await page.goto(url);
  await expect(page.locator('.fn-status')).toHaveAttribute('data-state', 'valid', { timeout: 20000 });
  await expect(page.locator('.fn-journey')).toHaveCount(0);
  await expect(page.locator('.fn-editor .fn-matrix-object').first()).toBeAttached();
});

async function choose(page: Page, value: unknown) {
  const event = page.waitForEvent('filechooser');
  await page.keyboard.press('Control+x'); await page.keyboard.press('Control+x');
  const picker = page.getByRole('dialog', { name: 'Commands', exact: true });
  await picker.locator('.ProseMirror').fill('notebook.import-matrix');
  await page.keyboard.press('Enter');
  await (await event).setFiles({ name: 'inverse.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(value)) });
}

test('a detour used twice keeps the disclosure and the evidence with the question that opened it', async ({ page }) => {
  const guide = inverse.guide;
  const pinned = publishJourney({ ...inverse, guide: { ...guide, passages: guide.passages.map(p =>
    p.id === 'stretch' ? { ...p, detour: 'projection' } : p) } });
  await page.goto(url);
  await expect(page.locator('.fn-status')).toHaveAttribute('data-state', 'valid');
  await choose(page, pinned);
  await expect(page).toHaveURL(candidate + '&pin=' + pinned.digest);
  const first = page.locator('#stretch');
  const second = page.locator('#collapse');
  const title = 'What does the shadow keep?';
  await first.getByText(title, { exact: true }).click();
  await first.getByText('See the projection', { exact: true }).click();
  await expect(first.locator('.fn-math-object')).toHaveCount(1);
  await page.locator('#cancellation').getByRole('button', { name: 'How do we get the input back?' }).click();
  await expect(page.getByRole('button', { name: 'Return to the columns' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Return to the columns' }).click();
  await expect(first.getByText('See the projection', { exact: true })).toBeVisible();
  await expect(first.locator('.fn-math-object')).toHaveCount(1);
  await expect(second.getByText('See the projection', { exact: true })).toBeHidden();
  await expect(second.locator('.fn-math-object')).toHaveCount(0);
});

test('a pinned edition opens from the existing command in a clean profile with no author data', async ({ page }) => {
  test.setTimeout(60000);
  const title = 'Can we reconstruct the point? · Portable edition';
  const pinned = publishJourney({ ...inverse, guide: { ...inverse.guide, title } });
  const href = candidate + '&pin=' + pinned.digest;
  const errors: string[] = [], paths = new Set<string>();
  page.on('request', r => paths.add(new URL(r.url()).pathname));
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(href);
  await expect(page.getByRole('alert')).toContainText('missing here');
  await page.goto(url);
  await expect(page.locator('.fn-status')).toHaveAttribute('data-state', 'valid');
  await choose(page, { ...pinned, digest: '0'.repeat(64) });
  await expect(page.locator('.fn-status')).toContainText('checksum');
  await expect(page).toHaveURL(url);
  await choose(page, pinned);
  await expect(page).toHaveURL(href);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
  await page.locator('#cancellation').getByText('Keep a prediction or question', { exact: true }).click();
  await expect(page.getByLabel('What do you expect?')).toHaveValue('');
  await page.locator('#cancellation').getByText('Follow the columns', { exact: true }).click();
  await expect(page.getByLabel('Animation position')).toBeVisible({ timeout: 15000 });
  const source = pinned.journey.guide.passages.find(p => p.id === 'cancellation')!;
  await expect(page.locator('[data-matrix-occurrence]')).toHaveAttribute('data-matrix-occurrence', source.at.occurrence);
  expect([...paths].some(p => p.endsWith('/journeys/inverse.ts'))).toBe(false);
  expect(errors).toEqual([]);
});
