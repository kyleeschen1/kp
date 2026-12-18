import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

// Vite resolves paths before load hooks run. TypeScript expands globs before
// reading files. Both must see the old directory tree, including deleted files.
// Keep installed dependencies in the parent checkout identical for both runs.
export async function withNotebookBaseline<T>(root: string, revision: string, measure: (path: string) => Promise<T>) {
  if (!/^[a-f0-9]{40}$/.test(revision)) throw new Error('Expected a full commit ID.');
  const inputs = ['src', 'content', 'vendor', 'scripts', 'tests', 'config', 'domains', 'protocols', 'providers', 'server',
    'package.json', 'tsconfig.json', 'tsconfig.base.json'];
  const scratch = resolve(root, 'tmp/codex');
  await mkdir(scratch, { recursive: true });
  const dir = await mkdtemp(resolve(scratch, 'notebook-baseline-'));
  try {
    const archive = resolve(dir, 'sources.tar');
    const paths = new Set(execFileSync('git', ['ls-tree', '--name-only', revision], { cwd: root, encoding: 'utf8' }).split('\n'));
    if (!paths.has('src')) throw new Error('Missing notebook sources.');
    execFileSync('git', ['archive', '--format=tar', '--output', archive, revision, '--', ...inputs.filter(path => paths.has(path))], { cwd: root });
    execFileSync('tar', ['-xf', archive, '-C', dir]);
    return await measure(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

interface Chunk {
  file: string;
  imports: readonly string[];
  modules: readonly string[];
}

export function staticFiles(chunks: readonly Chunk[], entries: readonly string[]) {
  if (!entries.length) throw new Error('No emitted entry.');
  const files = new Set(entries);
  for (const file of files) {
    const chunk = chunks.find(item => item.file === file);
    if (!chunk) throw new Error(`Missing emitted dependency ${file}`);
    for (const dependency of chunk.imports) files.add(dependency);
  }
  return files;
}

// Count the entry AND the first selected view. Counting just the entry
// rewards adding a mandatory dynamic import, even if it saves no bytes.
export function selectedReaders(chunks: readonly Chunk[], initial: ReadonlySet<string>, historical: boolean) {
  const families = ['projection', 'composition', 'matrix', 'quadratic'] as const;
  const view = (family: typeof families[number]) => 'src/fraction-notebook/' + (family === 'quadratic' ? 'math' : family) + '-view.ts';
  const contains = (files: ReadonlySet<string>, module: string) =>
    chunks.some(chunk => files.has(chunk.file) && chunk.modules.includes(module));
  return families.map(family => {
    const path = 'src/fraction-notebook/' + family + '-reading.ts';
    const reader = chunks.find(chunk => chunk.modules.includes(path));
    if (!reader && !(historical && contains(initial, view(family)))) throw new Error('Missing reading ' + path);
    const files = staticFiles(chunks, reader ? [...initial, reader.file] : [...initial]);
    if (!contains(files, view(family))) throw new Error('Missing view for ' + family);
    if (!historical) for (const other of families) {
      if (other !== family && contains(files, view(other))) throw new Error(family + ' also loads ' + other);
    }
    return { family, files };
  });
}

// The public HTML now enters a small router before loading either an
// editor or a guide. Measure that router and each selected branch together.
// It is not a byte saving to move a mandatory import behind one await.
export function selectedNotebook(chunks: readonly Chunk[], initial: ReadonlySet<string>) {
  const base = 'src/fraction-notebook/';
  const choose = (files: ReadonlySet<string>, ...modules: string[]) => staticFiles(chunks, [...files, ...modules.map(path => {
    const match = chunks.find(c => c.modules.includes(path));
    if (!match) throw new Error('Missing notebook module ' + path);
    return match.file;
  })]);
  const editor = choose(initial, base + 'app.ts');
  if (!chunks.some(c => c.modules.includes(base + 'entry.ts'))) return { editor };
  const guide = choose(initial, 'content/authoring/journeys/inverse.ts', base + 'journey-reader.ts');
  const pinned = choose(initial, base + 'journey-store.ts', base + 'journey-reader.ts');
  const columns = choose(guide, base + 'matrix-reading.ts', 'src/experiments/matrix-column-combinations/linked-embed.ts');
  const modules = (files: ReadonlySet<string>) => chunks.filter(c => files.has(c.file)).flatMap(c => c.modules);
  for (const files of [guide, pinned, columns]) {
    if (modules(files).some(id => /src\/(editor-chat\/|fraction-notebook\/(app|editor|source-editor|composition-reading|quadratic-reading)\.ts)/.test(id)))
      throw new Error('A guided reading loaded editor or chat implementation.');
  }
  for (const files of [guide, pinned]) {
    if (modules(files).some(id => /node_modules\/katex\/.*\.[cm]?js$/.test(id)))
      throw new Error('Opening plain guide text loaded the KaTeX runtime before a mathematical view.');
  }
  if (modules(guide).some(id => /matrix-reading\.ts|matrix-column-combinations\/linked-embed\.ts/.test(id)))
    throw new Error('The opening already loads the matrix player.');
  if (modules(pinned).includes('content/authoring/journeys/inverse.ts'))
    throw new Error('An imported guide loads the built-in guide.');
  return { editor, guide, pinned, columns };
}
