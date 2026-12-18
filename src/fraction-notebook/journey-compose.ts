import { uuid, type UUID } from '../notebook/model.ts';
import { array, exact, object, text } from './json.ts';
import { readNotebook, type FractionNotebook } from './model.ts';
import { JourneyGap, readAddress, resolveMember, type JourneyAddress, type JourneyCell } from './journey-address.ts';

// A passage binds a question and its explanation to one piece of evidence.
// All three addresses share a source revision. No second copy of the prose.
export interface Passage {
  readonly id: string;
  readonly purpose: string;
  readonly assumptions: string;
  readonly needs: readonly string[];
  readonly teaches: string;
  readonly question: UUID;
  readonly answer: UUID;
  readonly hint: string;
  readonly at: JourneyAddress;
  readonly detour?: string;
  // Some questions refer to the last example ("halve that strip"). A
  // prerequisite alone would allow unrelated material to come between them.
  readonly continues?: string;
}
export interface Guide {
  readonly id: string;
  readonly title: string;
  readonly introduction: string;
  readonly route: readonly string[];
  readonly passages: readonly Passage[];
}
export interface Journey {
  readonly guide: Guide;
  readonly notebooks: readonly FractionNotebook[];
}
export interface Reading {
  readonly passage: Passage;
  readonly notebook: FractionNotebook;
  readonly question: string;
  readonly answer: string;
  readonly evidence: JourneyCell;
  readonly detour?: Reading;
}
export const journeyLimit = 128;
export function journeyKey(value: unknown) {
  const id = text(value, 80);
  if (!/^[a-z][a-z0-9-]*$/.test(id)) throw new JourneyGap('invalid-guide', 'Use a short stable key such as hidden-direction.');
  return id;
}
function prose(value: unknown) {
  const copy = text(value, 3000);
  if (!copy.trim() || /[\u0000-\u001f\u007f]/.test(copy))
    throw new JourneyGap('invalid-prose', 'Supply one readable paragraph without control characters.');
  return copy;
}
function readPassage(value: unknown): Passage {
  const p = object(value);
  exact(p, ['id', 'purpose', 'assumptions', 'needs', 'teaches', 'question', 'answer', 'hint', 'at', 'detour', 'continues']);
  return { id: journeyKey(p['id']), purpose: prose(p['purpose']), assumptions: prose(p['assumptions']),
    needs: array(p['needs'], 16).map(journeyKey), teaches: journeyKey(p['teaches']),
    question: uuid(p['question']), answer: uuid(p['answer']), hint: prose(p['hint']), at: readAddress(p['at']),
    ...('continues' in p ? { continues: journeyKey(p['continues']) } : {}),
    ...('detour' in p ? { detour: journeyKey(p['detour']) } : {}) };
}
function readGuide(raw: unknown): Guide {
  const g = object(raw);
  exact(g, ['id', 'title', 'introduction', 'route', 'passages']);
  const route = array(g['route'], journeyLimit).map(journeyKey);
  if (!route.length || new Set(route).size !== route.length)
    throw new JourneyGap('invalid-guide', 'Choose a nonempty route with distinct steps.');
  return { id: journeyKey(g['id']), title: prose(g['title']), introduction: prose(g['introduction']),
    route, passages: array(g['passages'], journeyLimit).map(readPassage) };
}

function paragraph(doc: FractionNotebook, id: UUID): string {
  const block = doc.cells.find(c => c.id === id);
  if (block?.type !== 'block' || block.title || block.children.length || block.folded || block.content.some(i => i.type !== 'text'))
    throw new JourneyGap('invalid-prose', 'Restore the complete plain question and reasoning paragraphs in the same notebook.');
  return prose(block.content.map(i => i.type === 'text' ? i.text : '').join(''));
}

export function pinnedReading(notebook: FractionNotebook, p: Passage): Reading {
  resolveMember(notebook, p.at);
  const evidence = notebook.cells.find(c => c.id === p.at.nodeId);
  if (!evidence || !('resource' in evidence) || evidence.folded)
    throw new JourneyGap('unsupported-view', 'Expose the referenced mathematical view in ' + p.id + '.');
  if (p.question === p.answer) throw new JourneyGap('invalid-prose', 'Use separate question and reasoning paragraphs.');
  return { passage: p, notebook, question: paragraph(notebook, p.question), answer: paragraph(notebook, p.answer), evidence };
}

function connect({ guide, notebooks }: Journey): readonly Reading[] {
  const sources = new Map<UUID, FractionNotebook>();
  for (const doc of notebooks) {
    if (sources.has(doc.id)) throw new JourneyGap('source-conflict', 'Keep one reviewed revision per notebook in a guide.');
    sources.set(doc.id, doc);
  }
  const passages = new Map(guide.passages.map(p => [p.id, p]));
  if (passages.size !== guide.passages.length)
    throw new JourneyGap('invalid-guide', 'Give every passage a distinct key.');
  const used = new Set<string>(), known = new Set<string>(), pinned = new Set<UUID>();
  function link(id: string, caller: string | undefined, side: boolean): Reading {
    const p = passages.get(id);
    if (!p) throw new JourneyGap('missing-passage', 'Restore the passage ' + id + ' or repair the route.');
    // One optional question always returns to its caller. It cannot supply
    // a premise to a learner who continues straight through the reading.
    if (side && (p.detour || guide.route.includes(id)))
      throw new JourneyGap('invalid-detour', 'Return directly to the question that opened this detour.');
    for (const need of p.needs) if (!known.has(need))
      throw new JourneyGap('missing-premise', 'Explain ' + need + ' before ' + id + '.');
    if (p.continues && (side || caller !== p.continues || !p.needs.includes(passages.get(caller)!.teaches)))
      throw new JourneyGap('missing-premise', 'Keep ' + id + ' immediately after ' + p.continues + ' on the main route and require its premise.');
    const notebook = sources.get(p.at.notebookId);
    if (!notebook) throw new JourneyGap('missing-source', 'Restore the pinned notebook for ' + id + '.');
    used.add(p.id); pinned.add(notebook.id);
    return { ...pinnedReading(notebook, p), ...(p.detour ? { detour: link(p.detour, id, true) } : {}) };
  }
  const route = guide.route.map((id, i) => {
    const main = link(id, guide.route[i - 1], false);
    known.add(main.passage.teaches);
    return main;
  });
  if (used.size !== passages.size || pinned.size !== sources.size)
    throw new JourneyGap('invalid-guide', 'Remove unattached passages and notebooks from the guide.');
  return route;
}

export function resolveJourney(raw: unknown) {
  try {
    const row = object(raw);
    exact(row, ['guide', 'notebooks']);
    const guide = readGuide(row['guide']);
    const notebooks = array(row['notebooks'], journeyLimit).map(readNotebook);
    const journey: Journey = { guide, notebooks };
    return { journey, route: connect(journey) };
  } catch (error) {
    if (error instanceof JourneyGap) throw error;
    throw new JourneyGap('invalid-guide', 'Repair the guide or restore its saved source. ' +
      (error instanceof Error ? error.message : 'Check the document fields.'));
  }
}

export function linearReading(raw: unknown): string {
  const { journey, route } = resolveJourney(raw);
  return [journey.guide.title, journey.guide.introduction, ...route.flatMap(section =>
    [section.passage.purpose, section.question, section.answer])].join('\n\n');
}
