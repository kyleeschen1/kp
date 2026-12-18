import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { loadConfigFromFile } from 'vite';
import { selectedNotebook, selectedReaders, staticFiles, withNotebookBaseline } from '../scripts/notebook-reading-cost.ts';
import { collectKpTypescriptImportClosure } from '../scripts/typescript-import-extractor.ts';
import { auditLibraryLane, libraryLanes } from '../src/architecture/library-lanes.ts';
import { resolveKpModuleOwnershipZone } from '../src/architecture/kp-module-ownership.ts';

const root = resolve(import.meta.dirname, '..');

test('cost baselines retain removed modules and clean up even when measurement fails', async t => {
  const scratch = resolve(root, 'tmp/codex');
  mkdirSync(scratch, { recursive: true });
  const repo = mkdtempSync(resolve(scratch, 'cost-fixture-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const git = (...args: string[]) => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false',
    '-c', 'user.name=Cost Test', '-c', 'user.email=cost@example.invalid', ...args], { cwd: repo, encoding: 'utf8' }).trim();
  git('init', '-b', 'main');
  mkdirSync(resolve(repo, 'src'));
  writeFileSync(resolve(repo, 'src/before.ts'), 'export const value = 1;');
  git('add', 'src/before.ts');
  git('commit', '-m', 'first');
  renameSync(resolve(repo, 'src/before.ts'), resolve(repo, 'src/after.ts'));
  let captured = '';
  await assert.rejects(withNotebookBaseline(repo, git('rev-parse', 'HEAD'), async dir => {
    captured = dir;
    assert.equal(readFileSync(resolve(dir, 'src/before.ts'), 'utf8'), 'export const value = 1;');
    assert.equal(existsSync(resolve(dir, 'src/after.ts')), false);
    throw new Error('measurement failed');
  }), /measurement failed/);
  assert.ok(captured && !existsSync(captured));
  assert.ok(existsSync(resolve(repo, 'src/after.ts')));
});

// These checks inspect the same checkout without editing it. Keep one graph
// for this test file only, so a later invocation always sees changed imports.
const libraryCheckEntries = [
  ...libraryLanes.map(lane => lane.entrypoint), 'src/math-resources/data-api.ts',
  'src/experiments/matrix-column-combinations/embed.ts',
  'src/experiments/matrix-column-combinations/linked-embed.ts',
  'src/matrix-reference/app.ts'
] as const;
let snapshot: ReturnType<typeof collectKpTypescriptImportClosure> | undefined;
function sourceGraph() {
  return snapshot ??= collectKpTypescriptImportClosure(root, libraryCheckEntries);
}

test('each lane has standalone commands, strict distinct ports and a host-free transitive API', () => {
  const graph = sourceGraph();
  const seen = new Set<string>(), queue = ['src/math-resources/data-api.ts'];
  while (queue.length) {
    const path = queue.pop()!; if (seen.has(path)) continue; seen.add(path);
    assert.doesNotMatch(path, /semantic-state\/|math-resources\/runtime|rendering\//, 'Data admission cannot import evaluation or paint');
    queue.push(...graph.localEdges.filter(edge => edge.importer === path).map(edge => edge.target));
  }
  assert.equal(new Set(libraryLanes.map(lane => lane.port)).size, libraryLanes.length);
  for (const lane of libraryLanes) {
    assert.deepEqual(auditLibraryLane(graph, lane), [], lane.id);
    for (const filename of ['index.html', 'README.md', 'vite.config.ts']) assert.ok(existsSync(resolve(root, lane.app, filename)));
    const pkg = JSON.parse(readFileSync(resolve(root, lane.app, 'package.json'), 'utf8'));
    for (const command of ['dev', 'build', 'test', 'typecheck']) assert.equal(typeof pkg.scripts[command], 'string');
    assert.equal(pkg.private, true);
    assert.notEqual(resolveKpModuleOwnershipZone(lane.entrypoint)?.id, 'application');
  }
});
test('transitive reexports and type edges cannot hide hosts, sibling lanes or missing imports', () => {
  const lane = libraryLanes[0], helper = `${lane.source}helper.ts`;
  for (const forbidden of ['src/fraction-notebook/vim.ts', 'src/editor-chat/panel.ts', 'src/experiments/graph.ts', 'src/math-resources/model.ts']) {
    const graph = { sourcePaths: [lane.entrypoint, helper, forbidden], unresolvedLocalReferences: [], localEdges: [
      { importer: lane.entrypoint, target: helper }, { importer: helper, target: forbidden }
    ] };
    assert.equal(auditLibraryLane(graph, lane).length, 1, forbidden);
  }
  assert.match(auditLibraryLane({ sourcePaths: [lane.entrypoint], localEdges: [],
    unresolvedLocalReferences: [{ importer: lane.entrypoint, specifier: './missing.ts' }] }, lane)[0]!, /unresolved/);
  assert.match(auditLibraryLane({ sourcePaths: [], localEdges: [], unresolvedLocalReferences: [] }, lane)[0]!, /Missing/);
});
test('effective lab configuration binds only its strict assigned localhost port and local output', async () => {
  for (const lane of libraryLanes) {
    const loaded = await loadConfigFromFile({ command: 'serve', mode: 'development' }, resolve(root, lane.app, 'vite.config.ts'));
    assert.ok(loaded);
    assert.equal(loaded.config.root?.replace(/\/$/, ''), resolve(root, lane.app));
    assert.equal(loaded.config.server?.host, '127.0.0.1');
    assert.equal(loaded.config.server?.port, lane.port);
    assert.equal(loaded.config.server?.strictPort, true);
    assert.equal(loaded.config.build?.outDir, 'dist');
  }
});
test('quadratic data and evaluators are core; notebook application and chat remain hosts', () => {
  for (const path of ['src/notebook/math-model.ts', 'src/notebook/math-runtime.ts', 'src/math-resources/model.ts'])
    assert.equal(resolveKpModuleOwnershipZone(path)?.id, 'neutral-core');
  for (const path of ['src/fraction-notebook/app.ts', 'src/editor-chat/panel.ts'])
    assert.equal(resolveKpModuleOwnershipZone(path)?.id, 'application');
  assert.equal(resolveKpModuleOwnershipZone('src/notebook/view.ts')?.id, 'experiment');
});
test('the bounded column embed cannot pull experiment hosts or notebook state into playback', () => {
  const graph = sourceGraph(), seen = new Set<string>();
  const queue = ['src/experiments/matrix-column-combinations/embed.ts', 'src/experiments/matrix-column-combinations/linked-embed.ts'];
  while (queue.length) {
    const path = queue.pop()!; if (seen.has(path)) continue; seen.add(path);
    assert.notEqual(resolveKpModuleOwnershipZone(path)?.id, 'experiment', path);
    assert.doesNotMatch(path, /src\/(fraction-notebook|editor-chat|math-resources|animation-player|matrix-reference)\//, path);
    queue.push(...graph.localEdges.filter(edge => edge.importer === path).map(edge => edge.target));
  }
  for (const host of ['entry.ts', 'reader.ts', 'author.ts', 'page.ts'])
    assert.equal(resolveKpModuleOwnershipZone(`src/experiments/matrix-column-combinations/${host}`)?.id, 'experiment');
});
test('the independent reference card has no transitive editor, chat or 3D host dependency', () => {
  const graph = sourceGraph(), seen = new Set<string>(), queue = ['src/matrix-reference/app.ts'];
  while (queue.length) {
    const path = queue.pop()!; if (seen.has(path)) continue; seen.add(path);
    assert.doesNotMatch(path, /src\/(fraction-notebook|editor-chat|editor|animation-player)\/|graph-3d/, path);
    assert.notEqual(resolveKpModuleOwnershipZone(path)?.id, 'experiment', path);
    queue.push(...graph.localEdges.filter(edge => edge.importer === path).map(edge => edge.target));
  }
  assert.ok(seen.has('src/notebook/atomic-record.ts'));
  assert.ok(seen.has('src/interaction/row-picker.ts'));
  assert.ok(seen.has('src/experiments/matrix-column-combinations/embed.ts'));
});

test('each reading loads its own renderer without eagerly loading sibling views or the editor', () => {
  const dir = 'src/fraction-notebook/', entries = [dir + 'math-preview.ts', dir + 'journey-reader.ts'];
  const loader = dir + 'math-reading.ts';
  const { localEdges } = collectKpTypescriptImportClosure(root, entries);
  for (const entry of entries) {
    const closure = collectKpTypescriptImportClosure(root, [entry]);
    assert.ok(closure.localEdges.some(e => e.target === loader && e.kind === 'runtime'), entry);
  }
  for (const family of ['projection', 'composition', 'quadratic', 'matrix']) {
    const selected = dir + family + '-reading.ts';
    assert.ok(localEdges.some(e => e.importer === loader && e.target === selected && e.syntax === 'dynamic-import'));
    const eager = new Set([...entries, selected]);
    for (const file of eager) for (const edge of localEdges) {
      if (edge.importer === file && edge.kind === 'runtime' && edge.syntax !== 'dynamic-import') eager.add(edge.target);
    }
    assert.ok(!eager.has(dir + 'editor.ts'));
    for (const view of ['projection', 'composition', 'math', 'matrix']) {
      assert.equal(eager.has(dir + view + '-view.ts'), view === (family === 'quadratic' ? 'math' : family), family + ' / ' + view);
    }
  }
});

test('reader bytes count the chosen dynamic entry and shared dependencies once, even with cycles', () => {
  const dir = 'src/fraction-notebook/';
  const chunks = [
    { file: 'entry', imports: ['common'], modules: [] },
    { file: 'common', imports: ['entry'], modules: [] },
    ...['matrix', 'composition', 'projection', 'quadratic'].map(file => ({
      file, imports: ['common'], modules: [dir + file + '-reading.ts', dir + (file === 'quadratic' ? 'math' : file) + '-view.ts']
    }))
  ];
  const entry = staticFiles(chunks, ['entry']);
  for (const { family, files } of selectedReaders(chunks, entry, false))
    assert.deepEqual([...files].sort(), ['entry', 'common', family].sort());
  assert.throws(() => staticFiles(chunks, ['missing']), /Missing emitted/);
  assert.throws(() => selectedReaders(chunks.slice(0, -1), entry, false), /Missing reading/);
  const old = [{ file: 'entry', imports: ['common'], modules: [dir + 'math-view.ts'] }, ...chunks.slice(1, -1)];
  assert.equal(selectedReaders(old, entry, true).length, 4);
  assert.throws(() => selectedReaders(old, entry, false), /also loads quadratic/);
});

test('measure the router plus selected branch, and reject editor or built-in story leakage in a reading', () => {
  const file = (name: string, path = 'src/fraction-notebook/' + name + '.ts') =>
    ({ file: name, modules: [path], imports: ['common'] });
  const chunks = [
    { file: 'common', imports: [], modules: [] },
    file('entry'), file('app'), file('journey-reader'), file('journey-store'), file('matrix-reading'),
    file('story', 'content/authoring/journeys/inverse.ts'),
    file('columns', 'src/experiments/matrix-column-combinations/linked-embed.ts')
  ];
  const initial = new Set(['entry']);
  const paths = selectedNotebook(chunks, initial);
  assert.deepEqual(paths.editor, new Set(['entry','app','common']));
  assert.deepEqual(paths.pinned, new Set(['entry','common','journey-reader','journey-store']));
  assert.deepEqual(paths.columns, new Set(['entry','common','journey-reader','story','matrix-reading','columns']));
  const premature = chunks.map(c => c.file === 'common'
    ? { ...c, modules: ['node_modules/katex/dist/katex.mjs'] } : c);
  assert.throws(() => selectedNotebook(premature, initial), /loaded the KaTeX runtime/);
  assert.throws(() => selectedNotebook(chunks.slice(0, -1), initial), /Missing notebook module/);
  for (const [from, to] of [['journey-reader', 'app'], ['journey-store', 'story'], ['story', 'matrix-reading']]) {
    const dirty = chunks.map(c => c.file === from ? { ...c, imports: [...c.imports, to!] } : c);
    assert.throws(() => selectedNotebook(dirty, initial), /loads|loaded/);
  }
});
