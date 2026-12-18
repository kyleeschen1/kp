import { sha256 } from '../kernel/sha256.ts';
import { uuid, type Reference, type UUID } from '../notebook/model.ts';
import { invalidResourceFields } from '../math-resources/data-api.ts';
import { mathDraftError } from '../notebook/math-model.ts';
import { validProjectionDraft } from '../projection-explanation/resource.ts';
import { validCompositionDraft } from '../composition-explanation/resource.ts';
import { exact, object, text } from './json.ts';
import { matrixOccurrence } from './matrix-data.ts';
import { readNotebook, type Cell, type FractionNotebook } from './model.ts';

export class JourneyGap extends Error {
  readonly status = 'repair-required';
  readonly code: 'invalid-address' | 'missing-target' | 'changed-target' | 'stale-source' | 'unsupported-member' | 'invalid-draft'
    | 'invalid-guide' | 'missing-source' | 'source-conflict' | 'unsupported-view' | 'invalid-detour'
    | 'missing-premise' | 'missing-passage' | 'invalid-prose' | 'private-source' | 'invalid-transfer' | 'invalid-attempt';
  constructor(code: JourneyGap['code'], message: string) {
    super(message); this.name = 'JourneyGap'; this.code = code;
  }
}

const members = ['column.0', 'column.1', '00', '01', '10', '11', 'input', 'result',
  'quadratic', 'derivative', 'tangent', 'projection', 'composition'] as const;
export type JourneyMember = typeof members[number];
function readMember(raw: unknown): JourneyMember {
  const found = members.find(name => name === raw);
  if (!found) throw new JourneyGap('unsupported-member', 'Select a supported part of the mathematical object.');
  return found;
}
export interface JourneyAddress extends Reference {
  readonly resource: UUID;
  readonly occurrence: UUID;
  readonly view: string;
  readonly member: JourneyMember;
  readonly semanticId: string;
  readonly revision: number;
  readonly digest: string;
}

export function readAddress(raw: unknown): JourneyAddress {
  try {
    const v = object(raw);
    exact(v, ['notebookId', 'nodeId', 'resource', 'occurrence', 'view', 'member', 'semanticId', 'revision', 'digest']);
    const revision = v['revision'], digest = text(v['digest'], 64);
    if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0 || !/^[a-f0-9]{64}$/.test(digest))
      throw new JourneyGap('invalid-address', 'Restore the pinned notebook revision and digest.');
    return Object.freeze({ notebookId: uuid(v['notebookId']), nodeId: uuid(v['nodeId']), resource: uuid(v['resource']),
      occurrence: uuid(v['occurrence']), view: text(v['view'], 30), member: readMember(v['member']),
      semanticId: text(v['semanticId'], 100), revision, digest });
  } catch (error) {
    if (error instanceof JourneyGap) throw error;
    throw new JourneyGap('invalid-address', 'Recreate the link from a saved notebook.');
  }
}

export type JourneyCell = Extract<Cell, { resource: UUID }>;
function identity(doc: FractionNotebook, cell: JourneyCell, member: JourneyMember) {
  const invalid = () => { throw new JourneyGap('invalid-draft', 'Finish the source edit before referring to this explanation.'); };
  if (cell.type === 'matrixObject') {
    const { document: source, view } = matrixOccurrence(doc.matrixResources ?? [], cell.resource, cell.occurrence);
    if (invalidResourceFields(source).length) invalid();
    // These are the original product owner's parts, never IDs for a copy of its paint.
    const semanticId = member === 'input' ? source.vector.id : member === 'result' ? source.result.id
      : /^(column\.[01]|[01]{2})$/.test(member) ? source.matrix.id + '.' + member : undefined;
    if (semanticId) return { semanticId, view: view.view, occurrence: view.id };
  } else {
    const target = { semanticId: cell.resource, view: cell.view, occurrence: cell.id };
    if (cell.type === 'mathObject') {
      const rows = doc.mathematics?.resources ?? [];
      const resource = rows.find(r => r.id === cell.resource);
      if (resource?.kind === member) {
        if (mathDraftError(resource) || (resource.kind !== 'quadratic' && rows.some(r => r.id === resource.source && mathDraftError(r)))) invalid();
        return target;
      }
    }
    if (cell.type === 'projectionObject' && member === 'projection') {
      if (!doc.projectionResources?.some(r => r.id === cell.resource && validProjectionDraft(r.draft))) invalid();
      return target;
    }
    if (cell.type === 'compositionObject' && member === 'composition') {
      if (!doc.compositionResources?.some(r => r.id === cell.resource && validCompositionDraft(r.draft))) invalid();
      return target;
    }
  }
  throw new JourneyGap('unsupported-member', 'This part does not belong to the selected object.');
}

// Reorder and undo can reuse both a position and a revision number. Always
// locate by identity first, then compare the complete admitted snapshot.
export function pinMember(raw: unknown, nodeId: UUID, member: JourneyMember): JourneyAddress {
  const doc = readNotebook(raw);
  const cell = doc.cells.find(c => c.id === nodeId);
  if (!cell || !('resource' in cell)) throw new JourneyGap('missing-target', 'Restore the original mathematical cell.');
  return Object.freeze({ notebookId: doc.id, nodeId: cell.id, resource: cell.resource, member: readMember(member),
    ...identity(doc, cell, member), revision: doc.revision, digest: sha256(JSON.stringify(doc)) });
}

export function inspectMember(raw: unknown, address: unknown) {
  const pin = readAddress(address);
  const current = pinMember(raw, pin.nodeId, pin.member);
  if (current.view !== pin.view && !['equation', 'graph', 'columns', 'inputs', 'explanation'].includes(pin.view))
    throw new JourneyGap('unsupported-view', 'Use an existing notebook view. A new treatment needs a checked reader.');
  if (current.notebookId !== pin.notebookId || current.resource !== pin.resource || current.occurrence !== pin.occurrence
      || current.semanticId !== pin.semanticId || current.view !== pin.view)
    throw new JourneyGap('changed-target', 'Reopen the original notebook, occurrence and member.');
  const exactRevision = current.digest === pin.digest && current.revision === pin.revision;
  return { status: exactRevision ? 'current' as const : 'review' as const, current, pin };
}

export function resolveMember(raw: unknown, address: unknown): JourneyAddress {
  const inspection = inspectMember(raw, address);
  if (inspection.status === 'review')
    throw new JourneyGap('stale-source', 'Compare this revision with the pinned source before updating the link.');
  return inspection.pin;
}
