import { pathToFileURL } from 'node:url';
import { FractionNotebookGap } from '../src/fraction-notebook/model.ts';
import { authorNotebook, examples, type ExampleKind } from '../src/fraction-notebook/author.ts';
import { notebookExample } from './find-math.ts';
export { authorNotebook, type ExampleKind };

function isExampleKind(name: string): name is ExampleKind { return Object.hasOwn(examples, name); }
export function parseNotebookArgs(args: readonly string[]) {
  if (args[0] === '--example') {
    const route = args.length === 2 && args[1] ? notebookExample(args[1]) : undefined;
    if (!route) throw new FractionNotebookGap('Supply one exact mathematical library ID.');
    if (route.kind === 'reference-only') throw new FractionNotebookGap(route.reason);
    return parseNotebookArgs(route.args);
  }
  const [kind, values, question, revisit] = args;
  if (args.length !== 4 || !kind || !isExampleKind(kind) || !values || !question || !revisit)
    throw new FractionNotebookGap('Use <example> <comma-separated values> <question> <return prompt>.\n' +
      Object.entries(examples).map(([name, example]) => name + ' ' + example.fields).join('\n'));
  return authorNotebook(kind, values.split(',').map(s => s.trim()), question, revisit);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { process.stdout.write(JSON.stringify(parseNotebookArgs(process.argv.slice(2)), null, 2) + '\n'); }
  catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
}
