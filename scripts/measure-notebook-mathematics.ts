import { build } from 'vite';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { selectedReaders, selectedNotebook, staticFiles, withNotebookBaseline } from './notebook-reading-cost.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
// Accepted workspace immediately before M0; comparison reads Git objects and
// never checks out, rewrites or measures a reduced surrogate application.
const args = process.argv.slice(2);
const readerOnly = args[0] === '--reader-only';
if (readerOnly) args.shift();
if (args.length && (args.length !== 2 || args[0] !== '--baseline' || !/^[a-f0-9]{40}$/.test(args[1]!)))
  throw new Error('Use [--reader-only] [--baseline <full commit ID>].');
const baseline = args[1] ?? '1c1e8791c06f106f7237a2a92666309bf9b6ece5';
const sources = [
  ['notebook', 'src/fraction-notebook/app.ts'],
  ['native-reader', 'src/reader/app/exemplar-entry.ts'],
  ['mathematical-reading', 'src/fraction-notebook/math-preview.ts']
] as const;
async function measure(root: string, label: string, entry: string, before: boolean) {
  if (label === 'notebook' && existsSync(resolve(root, 'src/fraction-notebook/entry.ts')))
    entry = 'src/fraction-notebook/entry.ts';
  const output = await build({ root, configFile: false, publicDir: false, logLevel: 'silent', base: './',
    build: { write: false, minify: true, target: 'esnext', cssCodeSplit: true,
      rolldownOptions: { input: resolve(root, entry), preserveEntrySignatures: 'strict' } } });
  const files: { file: string; raw: number; gzip: number }[] = [];
  const chunks: { file: string; entry: boolean; imports: readonly string[]; dynamicImports: readonly string[]; modules: readonly string[] }[] = [];
  for (const result of Array.isArray(output) ? output : [output]) {
    if (!('output' in result)) throw new Error('Expected a finished build.');
    for (const item of result.output) {
      const bytes = Buffer.from(item.type === 'chunk' ? item.code : item.source);
      files.push({ file: item.fileName, raw: bytes.length, gzip: gzipSync(bytes).length });
      if (item.type === 'chunk') chunks.push({ file: item.fileName, entry: item.isEntry, imports: item.imports, dynamicImports: item.dynamicImports,
        modules: Object.keys(item.modules).map(path => relative(root, path)).sort() });
    }
  }
  const rootFiles = staticFiles(chunks, chunks.filter(chunk => chunk.entry).map(chunk => chunk.file));
  const notebook = label === 'notebook' ? selectedNotebook(chunks, rootFiles) : undefined;
  const initial = notebook?.editor ?? rootFiles;
  const total = (selected: typeof files) => ({ files: selected.length, raw: selected.reduce((sum, f) => sum + f.raw, 0), gzip: selected.reduce((sum, f) => sum + f.gzip, 0) });
  const initialModules = chunks.filter(chunk => initial.has(chunk.file)).flatMap(chunk => chunk.modules);
  if (label === 'notebook' && !before && initialModules.some(module => /(?:projection|composition)-explanation\/(?:model|player|graph|notation)\.ts|fraction-notebook\/(?:projection|composition)-(?:controller|runtime|view|reading)\.ts/.test(module)))
    throw new Error('Projection/composition evaluation and rendering must remain lazy outside its selected notebook.');
  if (label === 'notebook' && !before && initialModules.some(module => /math-runtime|math-controller|matrix-runtime|matrix-controller|math-discovery\/|quadratic-forms|fraction-notebook\/(math-discovery|contextual-revision|revision-transport)\.ts|math-resources\/runtime|matrix-column-combinations\/(embed|linked-embed|column-graph|column-geometry|player|presentation)|graph-2d-svg|graph-3d/.test(module)))
    throw new Error('The ordinary notebook acquired a mathematical runtime or renderer eagerly.');
  if (label === 'mathematical-reading' && chunks.some(chunk => chunk.modules.some(module => /graph-3d|animation-catalogue|mathjs/.test(module))))
    throw new Error('The mathematical reading acquired an unrelated 3D/catalogue runtime.');
  const selected = label === 'mathematical-reading'
    ? selectedReaders(chunks, initial, before).map(({ family, files: loaded }) => ({
        family, js: total(files.filter(f => loaded.has(f.file)))
      })) : notebook ? Object.entries(notebook).map(([family, loaded]) => ({
        family, js: total(files.filter(f => loaded.has(f.file)))
      })) : undefined;
  const summary = { label, selected, revision: before ? baseline : 'working-tree', initialJs: total(files.filter(f => initial.has(f.file))),
    completeJsCss: total(files.filter(f => /\.(js|css)$/.test(f.file))), completeEmitted: total(files) };
  console.log(JSON.stringify(summary));
  return { ...summary, files, chunks };
}
async function measureTypes(root: string, before: boolean) {
  const { default: ts } = await import('typescript');
  const configPath = resolve(root, 'config/typescript/tsconfig.fraction-notebook.json');
  const config = ts.readConfigFile(configPath, ts.sys.readFile);
  if (config.error) throw new Error(ts.flattenDiagnosticMessageText(config.error.messageText, '\n'));
  const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(configPath));
  const program = ts.createProgram(parsed.fileNames, parsed.options);
  const diagnostics = [...parsed.errors, ...ts.getPreEmitDiagnostics(program)];
  if (diagnostics.length) throw new Error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
    getCanonicalFileName: path => path, getCurrentDirectory: () => root, getNewLine: () => '\n'
  }));
  const summary = { revision: before ? baseline : 'working-tree', rootFiles: parsed.fileNames.length, files: program.getSourceFiles().length,
    types: program.getTypeCount(), instantiations: program.getInstantiationCount() };
  console.log(JSON.stringify({ typecheck: summary })); return summary;
}
async function compare(previous?: string) {
  const consumers = [];
  for (const [label, entry] of sources) {
    if (readerOnly && label !== 'mathematical-reading') continue;
    if (previous && (readerOnly || label !== 'mathematical-reading' || existsSync(resolve(previous, entry)))) consumers.push(await measure(previous, label, entry, true));
    consumers.push(await measure(root, label, entry, false));
  }
  const typechecks = readerOnly || !previous ? [] : [await measureTypes(previous, true), await measureTypes(root, false)];
  return { consumers, typechecks };
}
const { consumers, typechecks } = readerOnly && !args.length ? await compare() : await withNotebookBaseline(root, baseline, compare);
const qualification = readerOnly
  ? 'Reader only. Selected JS includes the entry and the chosen reading with static imports. Further lazy actions, HTML, HTTP overhead, type checks and other consumers are excluded. Gzip is a per-file estimate.'
  : 'Independent production consumers, including every reachable lazy chunk and emitted asset. Notebook initial JS includes the router and editor with static dependencies. Guide and pinned include their selected reading branch. Columns adds the matrix reader and linked player. Other dynamic actions are excluded from these selections. Complete emitted includes all emitted font formats and inline assets; gzip is a per-file estimate, not HTTP transfer. HTML, API payloads, network overhead and server work are excluded. Type comparisons use each revision’s complete scoped config and current installed dependencies; the current config adds mathematical, rendering and cache consumers. Runtime/paint measurements are separate in visual:notebook-mathematics.';
await mkdir(resolve(root, 'tmp/codex/notebook-mathematics-cost'), { recursive: true });
await writeFile(resolve(root, 'tmp/codex/notebook-mathematics-cost', readerOnly ? 'reader.json' : 'production.json'), JSON.stringify({ qualification, consumers, typechecks }, null, 2));
console.log(qualification);
