import { resolve } from 'node:path';
import type { UserConfig } from 'vite';
import { authorJourney } from './author-journey.ts';
import { notebookThemeBootstrap } from './notebook-theme-bootstrap.ts';
import { kpViteProductionBuild } from './kp-vite-config-helpers.ts';
import { openPinned } from '../src/fraction-notebook/journey-transfer.ts';

// Deliberate allowlist. New drafts in the author's directory and local
// predictions are never included by discovering files or workspace records.
export const examples = ['inverse', 'sensors', 'derivative', 'jacobian', 'stability', 'arch'] as const;
export const alternative = ['jacobian', '--route', 'content/authoring/journeys/requests/geometry-first.json'] as const;

export function reviewNotebook(root: string): UserConfig {
  const theme = notebookThemeBootstrap();
  const folder = resolve(root, 'experiments/fraction-notebook');
  return {
    appType: 'mpa', publicDir: false,
    preview: { host: '127.0.0.1', port: 4196, strictPort: true, cors: false },
    build: kpViteProductionBuild({ outDir: 'tmp/codex/connected-notebooks', entries: {
      notebook: resolve(folder, 'index.html'),
      preview: resolve(folder, 'math-preview.html'),
      signed: resolve(root, 'experiments/polynomial-accumulation/index.html')
    } }),
    plugins: [{
      name: 'kp-connected-notebook-review',
      transformIndexHtml: { order: 'post', handler(html, { filename }) {
        return filename.startsWith(folder + '/') ? theme.inject(html) : html;
      } },
      async generateBundle() {
        const emit = (path: string, source: string) => this.emitFile({ type: 'asset', fileName: 'guides/' + path, source });
        for (const key of [...examples, 'geometry-first']) {
          const args = key === 'geometry-first' ? alternative : [key];
          const source = await authorJourney([...args, '--export']);
          const { route } = openPinned(JSON.parse(source));
          emit(key + '.json', source + '\n');
          // Plain text is also opened directly or saved to disk. Without a
          // UTF-8 signature a browser can decode the math as Windows-1252.
          emit(key + '.txt', '\uFEFF' + await authorJourney(args) + '\n');
          // The alternate order reuses exactly the same source files.
          if (key === 'geometry-first') continue;
          const used = new Set<string>();
          for (const part of route.flatMap(r => r.detour ? [r, r.detour] : [r])) {
            if (used.has(part.passage.id)) continue;
            used.add(part.passage.id);
            emit(key + '/' + part.passage.id + '.json', JSON.stringify(part.notebook, null, 2) + '\n');
          }
        }
      }
    }]
  };
}
