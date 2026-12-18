import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import { kpViteProductionBuild, kpViteProjectRoot } from '../../scripts/kp-vite-config-helpers.ts';
const root = kpViteProjectRoot(new URL('../../', import.meta.url).href);
// The connected notebook review has its own loopback output. The original
// notebook build and the site's production inputs stay unchanged.
export default defineConfig(async ({ mode }) => {
  if (mode === 'journey') {
    const { reviewNotebook } = await import('../../scripts/connected-notebook-preview.ts');
    return reviewNotebook(root);
  }
  return { base: './', build: kpViteProductionBuild({ outDir: 'dist/notebook', entries: {
    notebook: resolve(root, 'experiments/notebook/index.html'),
    notebookReader: resolve(root, 'experiments/notebook/reader.html')
  } }) };
});
