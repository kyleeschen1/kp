import { uuid, newId, type UUID } from '../notebook/model.ts';
import { deriveMathResource, mathDraftError, quadraticDigest, readNotebookMathematics,
  type DerivativeResource, type NotebookMathematics, type QuadraticBinding, type QuadraticResource } from '../notebook/math-model.ts';
import { array, exact, fail, object } from './json.ts';

export interface QuadraticPublication {
  readonly owner: UUID;
  readonly revision: number;
  readonly withdrawn: boolean;
  readonly source: QuadraticResource;
}

export function readQuadratics(raw: unknown): readonly QuadraticPublication[] {
  const seen = new Set<UUID>();
  return array(raw, 64).map(item => {
    const row = object(item);
    exact(row, ['owner', 'revision', 'source', 'withdrawn']);
    const source = readNotebookMathematics({ schemaVersion: 1, resources: [row['source']] }).resources[0];
    const revision = row['revision'], withdrawn = row['withdrawn'];
    if (!source || source.kind !== 'quadratic' || mathDraftError(source)) return fail('Publish a complete source quadratic.');
    if (seen.has(source.id)) return fail('A source may have only one current publication.');
    seen.add(source.id);
    if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1 || typeof withdrawn !== 'boolean')
      return fail('Restore a valid publication revision.');
    return { owner: uuid(row['owner']), source, revision, withdrawn };
  });
}

export function publishQuadratic(all: readonly QuadraticPublication[], owner: UUID, source: QuadraticResource,
  expected: number | null, withdrawn = false) {
  const previous = all.find(row => row.source.id === source.id);
  if ((previous?.revision ?? null) !== expected) return fail('The publication changed. Review it before publishing again.');
  if (previous && previous.owner !== owner) return fail('Publish from the original notebook.');
  if (withdrawn && !previous) return fail('Publish the source before withdrawing it.');
  const next = { owner, revision: (expected ?? 0) + 1, withdrawn, source: withdrawn ? previous?.source : source };
  return readQuadratics([...all.filter(row => row !== previous), next]);
}

function binding(row: QuadraticPublication, mode: QuadraticBinding['mode']): QuadraticBinding {
  return { owner: row.owner, source: row.source.id, mode, revision: row.revision, digest: quadraticDigest(row.source) };
}

export function derivePublished(target: UUID, math: NotebookMathematics, raw: QuadraticPublication, mode: QuadraticBinding['mode']) {
  const row = readQuadratics([raw])[0]!;
  if (row.withdrawn) return fail('The source is withdrawn.');
  if (row.owner === target) return fail('Use the ordinary derivative command in the source notebook.');
  const snapshot = { ...row.source, id: newId() };
  const derived = deriveMathResource(snapshot, 'derivative');
  if (derived.kind !== 'derivative') return fail('The derivative recipe is unavailable.');
  const derivative: DerivativeResource = { ...derived, binding: binding(row, mode) };
  const mathematics = readNotebookMathematics({ schemaVersion: 1, resources: [...math.resources, snapshot, derivative] });
  return { mathematics, derivative };
}

export function setDerivativeMode(math: NotebookMathematics, id: UUID, mode: QuadraticBinding['mode']) {
  const target = math.resources.find(r => r.id === id);
  if (target?.kind !== 'derivative' || !target.binding) return fail('Select a published derivative.');
  return readNotebookMathematics({ schemaVersion: 1, resources: math.resources.map(r =>
    r === target ? { ...r, binding: { ...target.binding, mode } } : r) });
}

export type ReuseIssue = { readonly derivative: UUID; readonly reason: 'withdrawn' | 'missing' | 'stale' | 'conflict' };
export function refreshDerivatives(math: NotebookMathematics, publications: readonly QuadraticPublication[],
  affected?: ReadonlySet<UUID>) {
  const byId = new Map(readQuadratics(publications).map(row => [row.source.id, row]));
  const resources = [...math.resources], issues: ReuseIssue[] = [], changed: UUID[] = [];
  for (const [index, derivative] of math.resources.entries()) {
    if (derivative.kind !== 'derivative' || !derivative.binding || derivative.binding.mode === 'pinned') continue;
    const prior = derivative.binding, row = byId.get(prior.source);
    if (affected && !affected.has(derivative.id)) continue;
    const issue = (reason: ReuseIssue['reason']) => issues.push({ derivative: derivative.id, reason });
    if (!row) { issue('missing'); continue; }
    if (row.owner !== prior.owner) { issue('conflict'); continue; }
    if (row.withdrawn) { issue('withdrawn'); continue; }
    if (row.revision < prior.revision) { issue('stale'); continue; }
    if (row.revision === prior.revision) {
      if (quadraticDigest(row.source) !== prior.digest) issue('conflict');
      continue;
    }
    const local = resources.findIndex(r => r.id === derivative.source);
    if (local < 0) return fail('Restore the retained source.');
    resources[local] = { ...row.source, id: derivative.source };
    resources[index] = { ...derivative, revision: derivative.revision + 1, binding: binding(row, 'live') };
    changed.push(derivative.id);
  }
  return { changed, issues, mathematics: changed.length ? readNotebookMathematics({ schemaVersion: 1, resources }) : math };
}
