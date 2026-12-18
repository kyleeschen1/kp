import { readdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { JourneyGap } from '../src/fraction-notebook/journey-address.ts';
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

export async function authorJourney(args: readonly string[]) {
  const [id, option, key] = args;
  if (args.length === 1 && id === '--list')
    return (await readdir(directory)).filter(n => /^[a-z][a-z0-9-]*\.ts$/.test(n)).sort().map(n => n.slice(0, -3)).join('\n');
  if (!id) throw new JourneyGap('invalid-guide', 'Use --list or supply a guide key.');
  const { journey, route } = await loadGuide(id);
  if (args.length === 1) return linearReading(journey);
  const readings = route.flatMap(r => r.detour ? [r, r.detour] : [r]);
  if (args.length === 2 && option === '--sources') return readings.map(r =>
    [r.passage.id, r.passage.at.view, r.passage.at.member, r.passage.at.notebookId, r.passage.at.digest].join('\t')).join('\n');
  if (args.length === 3 && option === '--notebook') {
    const part = readings.find(r => r.passage.id === key);
    if (!part) throw new JourneyGap('missing-passage', 'Choose a passage shown by --sources.');
    return JSON.stringify(part.notebook, null, 2);
  }
  throw new JourneyGap('invalid-guide', 'Use <guide> [--sources | --notebook <passage>].');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { process.stdout.write(await authorJourney(process.argv.slice(2)) + '\n'); }
  catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
}
