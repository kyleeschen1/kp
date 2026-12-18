import { readNotebook } from '../src/fraction-notebook/model.ts';
import { readdir, readFile, stat } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { JourneyGap } from '../src/fraction-notebook/journey-address.ts';
import { publishJourney, openPinned } from '../src/fraction-notebook/journey-transfer.ts';
import { exampleIndex } from '../src/fraction-notebook/journey-search.ts';
import { previewRoute, routeRequest } from '../src/fraction-notebook/journey-recombine.ts';
import { reviewRevisions } from '../src/fraction-notebook/journey-revision.ts';
import { journeyKey, linearReading, resolveJourney } from '../src/fraction-notebook/journey-compose.ts';

const directory = new URL('../content/authoring/journeys/', import.meta.url);

export async function loadGuide(id: string) {
  const name = journeyKey(id) + '.ts';
  if (!(await readdir(directory)).includes(name)) throw new JourneyGap('missing-passage', 'Choose a guide shown by --list.');
  const source: unknown = (await import(new URL(name, directory).href)).default;
  const result = resolveJourney(source);
  if (result.journey.guide.id !== id) throw new JourneyGap('invalid-guide', 'Match the guide key to its file name.');
  return result;
}

async function guideKeys(folder = directory) {
  return (await readdir(folder)).filter(n => /^[a-z][a-z0-9-]*\.ts$/.test(n)).sort().map(n => n.slice(0, -3));
}

export async function authorJourney(args: readonly string[]): Promise<string> {
  const [id, option] = args;
  if (id === '--evidence') {
    const folder = new URL('evidence/', directory), keys = await guideKeys(folder);
    if (!option) return keys.join('\n');
    if (args.length !== 2 || !keys.includes(option))
      throw new JourneyGap('missing-passage', 'Choose a checked example listed by --evidence.');
    const evidence: unknown = (await import(new URL(option + '.ts', folder).href)).default;
    return JSON.stringify(evidence, null, 2);
  }
  if (id === '--open' && option) {
    const file = await stat(option);
    if (!file.isFile() || file.size > 5000000) throw new JourneyGap('invalid-transfer', 'Choose a guide under five megabytes.');
    const { edition, route } = openPinned(JSON.parse(await readFile(option, 'utf8')));
    return formatJourney({ journey: edition.journey, route }, args.slice(2));
  }
  if (args.length === 1 && id === '--list') return (await guideKeys()).join('\n');
  if (id === '--find') {
    const keys = await guideKeys();
    const sources = [];
    for (const key of keys) sources.push((await loadGuide(key)).journey);
    return JSON.stringify(exampleIndex(sources).find(args.slice(1).join(' ')), null, 2);
  }
  if (!id) throw new JourneyGap('invalid-guide', 'Use --list, --find <question>, --evidence or supply a guide key.');
  return formatJourney(await loadGuide(id), args.slice(1));
}

async function formatJourney(source: ReturnType<typeof resolveJourney>, args: readonly string[]) {
  if (args[0] === '--route') {
    if (args.length === 1) return JSON.stringify(routeRequest(source.journey), null, 2);
    const path = args[1]!;
    const file = await stat(path);
    if (!file.isFile() || file.size > 64000) throw new JourneyGap('invalid-guide', 'Choose a route request under 64 kilobytes.');
    const proposed: unknown = JSON.parse(await readFile(path, 'utf8'));
    source = previewRoute(source.journey, proposed);
    args = args.slice(2);
  }
  const { journey, route } = source;
  const flags = args;
  const [option, key] = flags;
  if (!flags.length) return linearReading(journey);
  if (flags.length === 1 && option === '--export') return JSON.stringify(publishJourney(journey));
  const readings = route.flatMap(r => r.detour ? [r, r.detour] : [r]);
  if (flags.length === 1 && option === '--sources') return readings.map(r =>
    [r.passage.id, r.passage.at.view, r.passage.at.member, r.passage.at.notebookId, r.passage.at.digest].join('\t')).join('\n');
  if (flags.length === 2 && option === '--compare' && key) {
    const file = await stat(key);
    if (!file.isFile() || file.size > 5000000) throw new JourneyGap('invalid-draft', 'Choose a saved notebook under five megabytes.');
    const revised = readNotebook(JSON.parse(await readFile(key, 'utf8')));
    const original = readings.find(r => r.notebook.id === revised.id);
    const report = reviewRevisions(journey).compare(revised, original?.passage.at.digest);
    return JSON.stringify(report, null, 2);
  }
  if (flags.length === 2 && option === '--notebook') {
    const part = readings.find(r => r.passage.id === key);
    if (!part) throw new JourneyGap('missing-passage', 'Choose a passage shown by --sources.');
    return JSON.stringify(part.notebook, null, 2);
  }
  throw new JourneyGap('invalid-guide', 'Use <guide> or --open <file>, then [--route [request.json]] [--export | --sources | --notebook <passage> | --compare <notebook>].');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { process.stdout.write(await authorJourney(process.argv.slice(2)) + '\n'); }
  catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
}
