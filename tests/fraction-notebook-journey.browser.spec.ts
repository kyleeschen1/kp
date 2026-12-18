import { test, expect, type Page } from '@playwright/test';
import { inverse } from '../content/authoring/journeys/inverse.ts';
import { reviewRevisions } from '../src/fraction-notebook/journey-revision.ts';
import { publishJourney } from '../src/fraction-notebook/journey-transfer.ts';

const url = '/experiments/fraction-notebook/?notebook=matrix';
const candidate = url + '&journey=inverse';

// Exercise the actual document reload. Firefox's automation reload can
// instead create a fresh entry with no state, covered by the new-tab case.
async function reloadReading(page: Page) {
  await Promise.all([page.waitForEvent('domcontentloaded'), page.evaluate(() => location.reload())]);
}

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
  await reloadReading(page);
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
    await reloadReading(page);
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

for (const width of [390, 1280]) test(`the return button keeps its click target when the algebra arrives late at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  let release!: () => void;
  const loading = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/matrix-reading.ts*', async request => { await loading; await request.continue(); });
  const back = page.getByRole('button', { name: 'Return to the columns' });
  let original: { x: number; y: number };
  try {
    await page.goto(candidate + '#cancellation');
    await page.locator('#cancellation').getByRole('button', { name: 'How do we get the input back?' }).click();
    await page.getByText('Opening the notebook…').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await back.scrollIntoViewIfNeeded();
    original = await back.evaluate(node => {
      const box = node.getBoundingClientRect();
      return { x: box.left + box.width/2, y: box.top + box.height/2 };
    });
  } finally { release(); await page.unrouteAll({ behavior: 'wait' }); }
  await expect(page.locator('.fn-math-equation .katex')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const settled = await back.boundingBox();
  expect(await back.evaluate((node, p) => node.contains(document.elementFromPoint(p.x, p.y)), original),
    JSON.stringify({ original, settled })).toBe(true);
  await page.mouse.click(original.x, original.y);
  await expect(page.locator('#cancellation')).toBeVisible();
});

test('clearing a private note is reversible until confirmed and a refused deletion keeps the words', async ({ page }) => {
  await page.goto(candidate + '#cancellation');
  const part = page.locator('#cancellation'), note = part.locator('.fn-journey-note');
  const text = 'Why did this zero survive?';
  await part.getByText('Keep a prediction or question', { exact: true }).click();
  const draft = note.getByLabel('What are you unsure about?');
  await draft.fill(text);
  await note.getByRole('button', { name: 'Keep this first thought' }).click();
  await part.getByRole('button', { name: 'How do we get the input back?' }).click();
  await page.getByRole('button', { name: 'Return to the columns' }).click();
  await expect(draft).toHaveValue(text);
  const ask = note.getByRole('button', { name: 'Clear my note' });
  const remove = note.getByRole('button', { name: 'Delete from this browser' });
  await ask.click();
  await note.getByRole('button', { name: 'Cancel' }).click();
  await expect(draft).toHaveValue(text);
  await page.evaluate(() => {
    const remove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = function(key: string) {
      if (key.startsWith('kp.journey.private.')) {
        Storage.prototype.removeItem = remove;
        throw new DOMException('Storage unavailable', 'SecurityError');
      }
      return remove.call(this, key);
    };
  });
  await ask.click(); await remove.click();
  await expect(note.getByRole('status')).toContainText(/could not confirm deletion/i);
  await expect(draft).toHaveValue(text);
  await expect(ask).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(note.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await remove.press('Enter');
  await expect(note.getByRole('combobox')).toBeFocused();
  await expect(draft).toHaveValue('');
  await expect(draft).toBeEditable();
  await expect(page.locator('body')).not.toContainText(text);
  await page.reload();
  await expect(draft).toHaveValue('');
  await expect(draft).toBeEditable();
});

test('restoring an open hint after clearing a note does not invent another request for help', async ({ page }) => {
  await page.goto(candidate + '#cancellation');
  const part = page.locator('#cancellation'), note = part.locator('.fn-journey-note');
  const records = () => page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('kp.journey.private.')));
  await part.getByText('Keep a prediction or question', { exact: true }).click();
  const hint = part.getByText('Hint', { exact: true });
  await hint.click();
  await expect(note).toContainText('Opened here · Hint');
  await part.getByText('Show the reasoning', { exact: true }).press('Enter');
  await expect(note).toContainText('Opened here · Hint, Reasoning');
  await note.getByRole('button', { name: 'Clear my note' }).click();
  await note.getByRole('button', { name: 'Delete from this browser' }).click();
  await expect(note).toContainText('Opened here · None yet');
  expect(await records()).toEqual([]);
  const opened = ['cancellation-hint', 'cancellation-answer', 'cancellation-note'];
  await expect.poll(() => page.evaluate(() => history.state?.place.open)).toEqual(expect.arrayContaining(opened));
  await reloadReading(page);
  await expect(hint.locator('..')).toHaveAttribute('open', '');
  await expect(note).toBeVisible();
  await page.evaluate(() => new Promise<void>(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  expect(await records()).toEqual([]);
  await expect(note).toContainText('Opened here · None yet');
  await hint.click();
  expect(await records()).toEqual([]);
  await hint.press('Enter');
  await expect(note).toContainText('Opened here · Hint');
  expect(await records()).toHaveLength(1);
});

test('two editions of the same column question retain independent return positions', async ({ page }) => {
  const review = reviewRevisions(inverse);
  const doc = review.reading('cancellation')!.notebook;
  const change = review.compare({ ...doc, revision: doc.revision + 1 });
  const second = publishJourney(review.reviewed(change, change.review));
  const part = page.locator('#cancellation');
  const slider = page.getByLabel('Animation position', { exact: true });
  const back = page.getByRole('button', { name: 'Return to the columns' });
  async function leaveAt(progress: string) {
    await part.getByText('Follow the columns', { exact: true }).click();
    await expect(slider).toHaveValue('0');
    await slider.fill(progress);
    await part.getByRole('button', { name: 'How do we get the input back?' }).click();
    await expect(back).toBeVisible();
    return page.url();
  }
  await page.goto(candidate + '#cancellation');
  const firstLink = await leaveAt('0.375');
  await page.goto(url);
  await expect(page.locator('.fn-status')).toHaveAttribute('data-state', 'valid');
  await choose(page, second);
  await expect(page).toHaveURL(candidate + '&pin=' + second.digest);
  const secondLink = await leaveAt('0.625');
  for (const [link, progress] of [[firstLink, '0.375'], [secondLink, '0.625']] as const) {
    await page.goto(link);
    await back.click();
    await expect(slider).toHaveValue(progress);
  }
});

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
