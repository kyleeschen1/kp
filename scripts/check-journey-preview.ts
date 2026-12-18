import assert from 'node:assert/strict';
import { chromium, firefox } from '@playwright/test';
import { authorJourney } from './author-journey.ts';
import { alternative, examples } from './connected-notebook-preview.ts';
import { openPinned } from '../src/fraction-notebook/journey-transfer.ts';
import { prepareMathNotebook } from '../src/fraction-notebook/math-document.ts';
import { readingKind } from '../src/fraction-notebook/journey-evidence.ts';
import { accumulation } from '../content/authoring/journeys/derivative.ts';

// Exercise the actual handoff origin. No development server, model or
// previous browser storage is needed to reopen its public files.
const base = 'http://127.0.0.1:4196';
const candidate = base + '/experiments/fraction-notebook/?notebook=matrix&journey=inverse';
async function download(path: string) {
  const response = await fetch(base + '/guides/' + path, { redirect: 'error' });
  assert.equal(response.status, 200, path);
  return response.text();
}

let files = 0;
for (const key of [...examples, 'geometry-first']) {
  const args = key === 'geometry-first' ? alternative : [key];
  const source = await download(key + '.json');
  const { route } = openPinned(JSON.parse(source));
  assert.equal(source, await authorJourney([...args,'--export']) + '\n');
  assert.equal(await download(key + '.txt'), await authorJourney(args) + '\n');
  if (key === 'geometry-first') continue;
  const seen = new Set<string>();
  for (const part of route.flatMap(r => r.detour ? [r, r.detour] : [r])) {
    if (seen.has(part.passage.id)) continue;
    const file = await download(key + '/' + part.passage.id + '.json');
    assert.deepEqual(prepareMathNotebook(readingKind(part), JSON.parse(file)).notebook, part.notebook);
    seen.add(part.passage.id); files++;
  }
}
console.log('Reopened ' + files + ' passage files and ' + (examples.length+1) + ' public editions with their linear readings.');

const engine = process.argv.includes('--firefox') ? firefox : chromium;
const browser = await engine.launch();
try {
  const context = await browser.newContext({ viewport: { width: 1152, height: 836 } });
  const failures: string[] = [];
  await context.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== base || url.pathname.startsWith('/api/')) {
      failures.push(url.pathname); await route.abort(); return;
    }
    await route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => failures.push(error.message));
  page.on('response', r => { if (r.status() >= 400) failures.push(r.status() + ' ' + r.url()); });
  // Fetch decodes as UTF-8 even if a top-level plain-text visit guesses a
  // different encoding. Check the characters a reader actually sees.
  for (const key of [...examples, 'geometry-first']) {
    const response = await page.goto(base + '/guides/' + key + '.txt');
    assert.equal(response?.status(), 200, key);
    assert.equal(await page.evaluate(() => document.characterSet), 'UTF-8', key);
    const args = key === 'geometry-first' ? alternative : [key];
    assert.equal(await page.locator('body').textContent(), await authorJourney(args) + '\n', key);
  }
  console.log(engine.name() + ' displays every plain reading in UTF-8.');
  await page.goto(candidate);
  await page.getByRole('link', { name: 'Go to the column question' }).click();
  const part = page.locator('#cancellation');
  await part.getByText('Keep a prediction or question', { exact: true }).click();
  await part.getByRole('combobox').selectOption('column.0');
  const draft = page.getByLabel('What do you expect?');
  await draft.fill('Two different inputs might give that zero.');
  await part.getByRole('button', { name: 'Keep this first thought' }).click();
  await part.getByText('Follow the columns', { exact: true }).click();
  const slider = page.getByLabel('Animation position', { exact: true });
  await slider.fill('0.375');
  await part.getByRole('button', { name: 'How do we get the input back?' }).click();
  const back = page.getByRole('button', { name: 'Return to the columns' });
  await back.waitFor();
  await page.reload();
  await page.getByText('The question you came from', { exact: true }).click();
  await page.getByText(/Two different inputs might give that zero/).first().waitFor();
  await back.click();
  await slider.waitFor();
  assert.equal(await slider.inputValue(), '0.375');
  assert.equal(await draft.inputValue(), 'Two different inputs might give that zero.');
  await page.goto(base + accumulation);
  await page.getByText('Inspect the exact totals', { exact: true }).click();
  const area = page.locator('[data-exact=signed]');
  await area.waitFor();
  assert.equal((await area.innerText()).trim(), '5/8');
  const arch = await download('arch/arch-width.json');
  const address = base + '/experiments/fraction-notebook/?notebook=quadratic';
  await page.goto(address);
  const command = async (name: string) => {
    await page.keyboard.press('Control+x');
    await page.keyboard.press('Control+x');
    const commands = page.getByRole('dialog', { name: 'Commands', exact: true });
    await commands.locator('.ProseMirror').fill(name);
    await page.keyboard.press('Enter');
    await commands.waitFor({ state: 'hidden' });
  };
  const chooser = page.waitForEvent('filechooser');
  await page.locator('.fn-status[data-state=valid]').waitFor({ state: 'attached' });
  await command('notebook.import-quadratic');
  await (await chooser).setFiles({ name: 'arch.json', mimeType: 'application/json', buffer: Buffer.from(arch) });
  const href = address + '&document=' + prepareMathNotebook('quadratic', JSON.parse(arch)).notebook.id;
  await page.waitForURL(href);
  const editor = page.locator('.fn-editor');
  await editor.getByText(/A model arch is four metres/).waitFor();
  const coefficient = editor.getByRole('textbox', { name: 'b', exact: true });
  const heading = editor.locator('[data-math-view=equation] .fn-math-heading');
  const path = editor.locator('.graph-curve path').first();
  const original = await path.getAttribute('d');
  assert.ok(original);
  assert.equal(await coefficient.inputValue(), '2');

  // Use the actual download. The editor must be able to hand a revision
  // back to an author without rewriting the claims that need attention.
  async function compareDownload() {
    const downloading = page.waitForEvent('download');
    await command('notebook.export-json');
    const file = await downloading;
    assert.equal(file.suggestedFilename(), 'mathematical-notebook.json');
    return JSON.parse(await authorJourney(['arch', '--compare', await file.path()]));
  }
  await coefficient.fill('0');
  await heading.click();
  const changed = await compareDownload();
  const redrawn = await path.getAttribute('d');
  assert.ok(redrawn && redrawn !== original);
  assert.deepEqual(changed.refresh, ['arch-width']);
  assert.deepEqual(changed.prose, []);
  assert.deepEqual(changed.review, ['arch-width', 'other-arch']);
  await command('notebook.undo');
  const restored = await compareDownload();
  assert.equal(await coefficient.inputValue(), '2');
  assert.equal(await path.getAttribute('d'), original);
  assert.deepEqual(restored.refresh, []);
  assert.deepEqual(restored.review, []);
  console.log('The exported edit changed one graph, flagged both claims and cleared both flags with one undo.');
  await page.goto(href + '&reading=1');
  const reader = page.frameLocator('iframe.fn-preview');
  await reader.getByText(/A model arch is four metres/).waitFor();
  await reader.locator('[data-form=factored][data-state=available] .katex').waitFor();
  assert.deepEqual(failures, []);
  console.log('Local preview passed the detour, restart, saved prediction, column position, signed area and ordinary editor import checks.');
} finally { await browser.close(); }
