import { pathToFileURL } from 'node:url';
import { mathLibraryRows, notebookHost, type MathLibraryEntry } from '../src/math-discovery/library.ts';
import { matchRows } from '../src/editor-rows/matching.ts';
import { examples, type ExampleKind } from './notebook-examples.ts';

export function notebookExample(id: string) {
  const entry = mathLibraryRows().find(row => row.id === id)?.resource;
  return entry && route(entry);
}

function route(entry: MathLibraryEntry) {
  const host = notebookHost(entry.family);
  if (!host) return { kind: 'reference-only', reason: 'This reference has no portable notebook authoring command.' } as const;
  const kind: ExampleKind = entry.id === 'math.derivative' ? 'derivative' : entry.id === 'math.tangent' ? 'tangent' : host;
  const example = examples[kind];
  return {
    kind: 'notebook', editor: '/experiments/fraction-notebook/?notebook=' + host,
    fields: example.fields.split(','),
    command: `npm run --silent author:notebook -- --example ${entry.id}`,
    args: [kind, example.values, example.question, example.revisit],
    verify: 'npm run check:notebook-authoring'
  } as const;
}

export function findMath(query: string) {
  const rows = mathLibraryRows().map(row => {
    const author = route(row.resource);
    // Keep discovery literal for agents. A fuzzy subsequence is too weak
    // to suggest that an unregistered mathematical operation is supported.
    const terms = Object.values(row.fields).filter(f => f.search !== 'none').map(f => f.text);
    terms.push(row.resource.description);
    if (author.kind === 'notebook' && (row.resource.kind === 'reference' || row.resource.id === 'math.derivative' || row.resource.id === 'math.tangent'))
      terms.push(author.args[2]);
    return { ...row, fields: {
      id: row.fields['id']!, title: { text: row.resource.title, display: 'primary', search: 'literal' },
      details: { text: terms.join(' '), display: 'hidden', search: 'literal' }
    } } as const;
  });
  const exact = rows.find(row => row.id === query.trim());
  const terms = query.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(term =>
    !/^(?:a|an|the|do|does|is|are|why|how|what|where|when|can|we|to|of|in|on|one|it|i|this|that|with|my)$/.test(term));
  const matches = exact ? [exact] : terms?.length ? matchRows(rows, terms.join(' ')).map(m => m.row) : [];
  if (!matches.length) return { kind: 'gap', query, repair: 'Try a library ID or fewer topic words. No matching explanation was found.' } as const;
  return { kind: 'matches', matches: matches.slice(0, 5).map(({ resource }) => ({
    id: resource.id, title: resource.title, href: resource.href, source: resource.source,
    requirements: resource.requirements, author: route(resource)
  })) } as const;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const result = findMath(process.argv.slice(2).join(' '));
  console.log(JSON.stringify(result, null, 2));
  if (result.kind === 'gap') process.exitCode = 1;
}
