import { sha256 } from '../kernel/sha256.ts';
import { invalidResourceFields } from '../math-resources/data-api.ts';
import { mathDraftError } from '../notebook/math-model.ts';
import type { UUID } from '../notebook/model.ts';
import { exact, object } from './json.ts';
import { JourneyGap } from './journey-address.ts';
import { resolveJourney, type Journey } from './journey-compose.ts';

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
  for (const doc of notebooks) {
    const parts = guide.passages.filter(p => p.at.notebookId === doc.id);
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

export function publishJourney(source: unknown): PinnedJourney {
  const { journey } = resolveJourney(source);
  assertPublic(journey);
  const serialized = JSON.stringify(journey);
  if (new TextEncoder().encode(serialized).length > 1000000)
    throw new JourneyGap('invalid-transfer', 'Split this guide into public files under one megabyte each.');
  return { format: pinnedFormat, digest: sha256(serialized), journey };
}

export function readPinned(raw: unknown): PinnedJourney {
  try {
    const row = object(raw);
    exact(row, ['format', 'digest', 'journey']);
    if (row['format'] === pinnedFormat) {
      const checked = publishJourney(row['journey']);
      if (checked.digest === row['digest']) return checked;
    }
  } catch (error) { if (error instanceof JourneyGap) throw error; }
  throw new JourneyGap('invalid-transfer', 'Choose the intact exported guide. Its format or checksum has changed.');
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
