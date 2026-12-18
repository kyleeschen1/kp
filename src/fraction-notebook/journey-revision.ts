import type { UUID } from '../notebook/model.ts';
import { readNotebook, type FractionNotebook } from './model.ts';
import { matrixOccurrence } from './matrix-data.ts';
import { JourneyGap, inspectMember } from './journey-address.ts';
import { pinnedReading, resolveJourney, type Reading } from './journey-compose.ts';

// A changed premise can matter even when the selected expression is unchanged.
// The derivative equation ignores c. Its graph also draws the original curve.
function dependencies({ evidence: cell, notebook: doc, question, answer }: Reading) {
  let claims: unknown, picture: unknown;
  switch (cell.type) {
    case 'matrixObject': {
      const { document: d, view } = matrixOccurrence(doc.matrixResources ?? [], cell.resource, cell.occurrence);
      claims = [d.matrix.id, d.matrix.entries, d.vector.id, d.vector.entries, d.result.id,
        doc.matrixNotes?.find(n => n.resource === d.id), doc.matrixBindings?.find(b => b.resource === d.id)];
      picture = [claims, view.view === 'graph' && view.extent];
      break;
    }
    case 'mathObject': {
      const rows = doc.mathematics!.resources;
      const target = rows.find(r => r.id === cell.resource)!;
      const source = target.kind === 'quadratic' ? target : rows.find(r => r.id === target.source);
      if (source?.kind !== 'quadratic') throw new JourneyGap('missing-source', 'Restore the source quadratic.');
      const { a, b, c } = source.coefficients;
      const shared = [source.id, source.name, target.name, a, b,
        target.kind === 'tangent' && target.at, target.kind === 'derivative' && target.binding];
      claims = [shared, c];
      picture = [shared, cell.view === 'graph' && cell.viewport, (cell.view === 'graph' || target.kind !== 'derivative') && c];
      break;
    }
    case 'compositionObject':
    case 'projectionObject': {
      const rows = cell.type === 'projectionObject' ? doc.projectionResources : doc.compositionResources;
      picture = claims = rows!.find(r => r.id === cell.resource)!.admitted;
    }
  }
  return { premise: JSON.stringify([claims, question, answer]), display: JSON.stringify(picture) };
}

interface Staged {
  readonly reading: Reading;
  readonly premise: string;
  readonly display: string;
}
function stage(reading: Reading): Staged {
  return { reading, ...dependencies(reading) };
}

export interface RevisionReport {
  readonly source: UUID;
  readonly digest: string;
  readonly checked: readonly string[];
  readonly refresh: readonly string[];
  readonly prose: readonly string[];
  readonly changedPremises: readonly string[];
  readonly review: readonly string[];
}

// Resolve the collection once. An edit thereafter visits just this notebook's
// references and the chain of claims that readers rely on downstream.
export function reviewRevisions(raw: unknown) {
  const { journey, route } = resolveJourney(raw);
  const resolved = new Map<string, Reading>();
  // Each occurrence tracks its own revision. Do not keep a nested, stale
  // copy of a side reading in the caller when its source is revised.
  for (const { detour, ...main } of route) {
    resolved.set(main.passage.id, main);
    if (detour) resolved.set(detour.passage.id, detour);
  }
  const index = new Map<UUID, string[]>(), follow = new Map<string, string[]>();
  const original = new Map<string, Staged>(), pending = new Set<string>();
  const docs = new Map(journey.notebooks.map(doc => [doc.id, doc]));
  for (const p of journey.guide.passages) {
    original.set(p.id, stage(resolved.get(p.id)!));
    index.set(p.at.notebookId, [...index.get(p.at.notebookId) ?? [], p.id]);
    for (const need of p.needs) follow.set(need, [...follow.get(need) ?? [], p.id]);
  }
  const preview = new Map(original);
  let report: RevisionReport | undefined;
  function downstream() {
    const ids = new Set(pending);
    for (const id of ids) {
      const { teaches, detour } = original.get(id)!.reading.passage;
      if (detour) ids.add(detour);
      for (const next of follow.get(teaches) ?? []) ids.add(next);
    }
    return Array.from(ids);
  }
  function compare(value: unknown, previousDigest?: string): RevisionReport {
    report = undefined;
    let doc: FractionNotebook;
    try { doc = readNotebook(value); }
    catch { throw new JourneyGap('invalid-draft', 'Repair the saved notebook. The last complete preview is still available.'); }
    const ids = index.get(doc.id);
    if (!ids?.length) throw new JourneyGap('missing-source', 'Choose a notebook already used in this guide.');
    const before = preview.get(ids[0]!)!.reading.passage.at;
    // Automatic refresh is forward only. A conscious undo/branch comparison
    // can present the exact snapshot it replaces, even if a revision repeats.
    const updates = ids.map(id => {
      const prior = preview.get(id)!;
      const p = prior.reading.passage;
      const { current } = inspectMember(doc, p.at);
      if (previousDigest === undefined ? current.digest !== before.digest && doc.revision <= before.revision
        : previousDigest !== before.digest)
        throw new JourneyGap('stale-source', 'Compare again against the latest preview before replacing this revision.');
      const next = stage(pinnedReading(doc, { ...p, at: current }));
      return { id, prior, next };
    });
    // Admit all occurrences or none. A broken side question must never leave
    // its caller displaying the new numbers alongside the old reasoning.
    const refresh: string[] = [], prose: string[] = [];
    for (const { id, prior, next } of updates) {
      if (next.display !== prior.display) refresh.push(id);
      if (next.reading.question !== prior.reading.question || next.reading.answer !== prior.reading.answer) prose.push(id);
      if (next.premise !== original.get(id)!.premise) pending.add(id); else pending.delete(id);
      preview.set(id, next);
    }
    docs.set(doc.id, doc);
    report = Object.freeze({ source: doc.id, digest: updates[0]!.next.reading.passage.at.digest,
      checked: Object.freeze([...ids]), refresh: Object.freeze(refresh), prose: Object.freeze(prose),
      changedPremises: Object.freeze([...pending]), review: Object.freeze(downstream()) });
    return report;
  }
  function reviewed(candidate: RevisionReport, acknowledged: readonly string[]) {
    if (!report || report !== candidate) throw new JourneyGap('stale-source', 'Reopen the most recent complete comparison.');
    const missing = report.review.filter(id => !acknowledged.includes(id));
    if (missing.length) throw new JourneyGap('missing-premise', 'Check each affected question and explanation before repinning. Remaining passages: ' + missing.join(', '));
    const passages = journey.guide.passages.map(p => preview.get(p.id)!.reading.passage);
    return resolveJourney({ guide: { ...journey.guide, passages }, notebooks: [...docs.values()] }).journey;
  }
  return { compare, reviewed, reading(id: string) { return preview.get(id)?.reading; } };
}
