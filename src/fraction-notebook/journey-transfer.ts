import { sha256 } from '../kernel/sha256.ts';
import { invalidResourceFields } from '../math-resources/data-api.ts';
import { mathDraftError } from '../notebook/math-model.ts';
import type { UUID } from '../notebook/model.ts';
import { exact, object } from './json.ts';
import { JourneyGap } from './journey-address.ts';
import { resolveJourney, type Journey, type Passage } from './journey-compose.ts';

export const pinnedFormat = 'kp.pinned-journey.v1';
export interface PinnedJourney {
  readonly format: typeof pinnedFormat;
  readonly digest: string;
  readonly journey: Journey;
}

function privateSource(): never {
  throw new JourneyGap('private-source', 'Publish a clean copy containing only the cited questions, reasoning and admitted mathematics. Your original stays on this device.');
}

// The digest includes all cells. Silently stripping a note would change the
// evidence. Reject mixed private/public documents instead of inventing a pin.
function assertPublic({ guide, notebooks }: Journey) {
  const references = new Map<UUID, Passage[]>();
  for (const p of guide.passages) {
    const id = p.at.notebookId;
    if (!references.has(id)) references.set(id, []);
    references.get(id)!.push(p);
  }
  for (const doc of notebooks) {
    const parts = references.get(doc.id) ?? [];
    const prose = new Set(parts.flatMap(p => [p.question, p.answer]));
    const resources = new Set<UUID>(parts.map(p => p.at.resource));
    if (doc.matrixBindings || doc.matrixNotes) privateSource();
    for (const r of doc.mathematics?.resources ?? []) {
      if (r.kind !== 'quadratic' && resources.has(r.id)) resources.add(r.source);
    }
    for (const r of doc.mathematics?.resources ?? []) {
      const title = r.kind === 'quadratic' ? 'f' : r.kind === 'derivative' ? 'f′' : 'T_f';
      if (r.kind === 'derivative' && r.binding) privateSource();
      if (mathDraftError(r) || !resources.has(r.id) || r.name !== title) privateSource();
    }
    for (const d of doc.matrixResources ?? []) {
      if (!resources.has(d.id) || invalidResourceFields(d).length) privateSource();
    }
    for (const pair of [...doc.projectionResources ?? [], ...doc.compositionResources ?? []]) {
      if (!resources.has(pair.id) || pair.draft.some((value, i) => value !== pair.admitted[i])) privateSource();
    }
    for (const cell of doc.cells) {
      if (Object.keys(cell.metadata).length) privateSource();
      if (cell.type === 'block') {
        if (!prose.has(cell.id) || cell.kind !== 'paragraph' || cell.children.length || cell.title || cell.folded ||
          cell.content.some(i => i.type !== 'text' || i.annotations.length)) privateSource();
      } else if (!('resource' in cell) || !resources.has(cell.resource) || cell.folded) privateSource();
    }
  }
}

// Return the readings checked in this call only. A persisted edition contains
// just the original format, digest and journey. Never trust a cached route
// alongside externally supplied bytes.
export function preparePublication(source: unknown) {
  const { journey, route } = resolveJourney(source);
  assertPublic(journey);
  const serialized = JSON.stringify(journey);
  if (new TextEncoder().encode(serialized).length > 1000000)
    throw new JourneyGap('invalid-transfer', 'Split this guide into public files under one megabyte each.');
  const edition: PinnedJourney = { format: pinnedFormat, digest: sha256(serialized), journey };
  return { edition, route };
}

export function publishJourney(source: unknown): PinnedJourney {
  return preparePublication(source).edition;
}

export function openPinned(raw: unknown) {
  try {
    const row = object(raw);
    exact(row, ['format', 'digest', 'journey']);
    if (row['format'] === pinnedFormat) {
      const checked = preparePublication(row['journey']);
      if (checked.edition.digest === row['digest']) return checked;
    }
  } catch (error) { if (error instanceof JourneyGap) throw error; }
  throw new JourneyGap('invalid-transfer', 'Choose the intact exported guide. Its format or checksum has changed.');
}

export function readPinned(raw: unknown): PinnedJourney {
  return openPinned(raw).edition;
}

export function inverseCandidate(source: Journey) {
  const { journey, route } = resolveJourney(source);
  const step = route.find(r => r.passage.id === 'cancellation');
  if (journey.guide.id !== 'inverse' || step?.evidence.type !== 'matrixObject' || step.passage.at.view !== 'columns'
    || step.passage.at.member !== 'column.1' || step.detour?.passage.id !== 'solve' || step.detour.passage.at.view !== 'equation'
    || step.detour.notebook !== step.notebook || step.detour.evidence.resource !== step.evidence.resource
    || route.some(r => [r, r.detour].some(p => p && p.evidence.type !== 'matrixObject' && p.evidence.type !== 'projectionObject')))
    throw new JourneyGap('unsupported-view', 'Use the inverse guide with its original linked column and algebra views. Open other examples in their own notebook readers.');
  return { journey, route, focus: step, sideReading: step.detour };
}
