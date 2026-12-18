import { expect, test, type Page } from '@playwright/test';

// The global error has no useful JS stack. Record prior deliveries in
// each document, reading layout only on failure so tracing does not cause a
// reflow during delivery. Leave the browser's own error observable.
async function traceResize(page: Page) {
  const warnings: string[] = [];
  page.on('console', event => {
    if (event.text().startsWith('KP resize ')) warnings.push(event.text());
  });
  await page.addInitScript(() => {
    const recent: { target: Element; size: string; at: number; stack: string }[] = [];
    window.ResizeObserver = class extends ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        const stack = new Error().stack?.split('\n').slice(2,4).join(' ') ?? '';
        super((entries, observer) => {
          for (const { target, contentRect } of entries) {
            recent.push({ target, at: performance.now(), size: contentRect.width + 'x' + contentRect.height, stack });
            if (recent.length > 16) recent.shift();
          }
          callback(entries, observer);
        });
      }
    };
    window.addEventListener('error', e => {
      if (!e.message.includes('ResizeObserver')) return;
      const at = performance.now();
      console.warn('KP resize ' + JSON.stringify({ page: location.pathname, message: e.message,
        last: recent.slice(-10).map(({ target, at: time, size, stack }) => ({
          tag: target.tagName, name: String(target.className).slice(0,50), sinceMs: Math.round(at-time),
          delivered: size, now: target.clientWidth + 'x' + target.clientHeight, stack
        }))
      }));
    });
  });
  return warnings;
}

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
  });
}

for (const kind of ['matrix', 'fraction']) test('resize settles for ' + kind + ' with the picker open and after closing', async ({ page }) => {
  const warnings = await traceResize(page);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/experiments/fraction-notebook/' + (kind === 'matrix' ? '?notebook=matrix' : ''));
  await expect(page.locator('.fn-status')).toHaveAttribute('data-state', 'valid');
  await settle(page);
  const bar = page.locator('.kp-workspace-frame .kp-modeline');
  const space = page.locator('.kp-modeline-space');
  const aligned = async () => {
    await settle(page);
    const frame = await bar.boundingBox(), reserved = await space.boundingBox();
    expect(frame).toBeTruthy();
    expect(reserved?.height).toBeCloseTo(frame!.height, 1);
    expect(frame!.height + frame!.y).toBeCloseTo(page.viewportSize()!.height, 0);
  };
  await aligned();
  for (const [width, height] of [[390,760],[1070,680]] as const) {
    await page.keyboard.press('Control+x');
    await page.keyboard.press('Control+x');
    const picker = page.getByRole('dialog', { name: 'Commands', exact: true });
    await expect(picker).toBeVisible();
    await page.setViewportSize({ width, height });
    await aligned();
    // A font or theme change can increase the height while the dialog still
    // owns the modeline and the editor occupies a shallower layout depth.
    await bar.evaluate(node => node.style.setProperty('--kp-modeline-min-height', '96px'));
    await aligned();
    await page.keyboard.press('Escape');
    await expect(picker).toBeHidden();
    await bar.evaluate(node => node.style.removeProperty('--kp-modeline-min-height'));
    await aligned();
  }
  expect(warnings, JSON.stringify(warnings.slice(-1))).toEqual([]);
  expect(errors).toEqual([]);
});
