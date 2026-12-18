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
