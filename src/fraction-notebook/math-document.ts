import { readNotebook } from './model.ts';
import type { UUID } from '../notebook/model.ts';

const resources = {
  matrix: 'matrixResources', composition: 'compositionResources',
  projection: 'projectionResources', quadratic: 'mathematics'
} as const;
export type MathNotebookKind = keyof typeof resources;

// readNotebook enforces one family and resolves every occurrence. Both
// preview and restore must additionally agree with the selected editor.
export function prepareMathNotebook(kind: MathNotebookKind, raw: unknown) {
  const notebook = readNotebook(raw);
  if (!notebook[resources[kind]] || notebook.cells.some(c => c.type === 'story'))
    throw new Error(`Choose an exported ${kind} notebook.`);
  return { notebook };
}

export function mathDocument(kind: MathNotebookKind, defaultId: UUID, id = defaultId) {
  // The quadratic editor predates the family names in URLs.
  const stem = kind === 'quadratic' ? 'mathematical' : kind;
  const suffix = id === defaultId ? '' : ':' + id;
  return {
    database: `kp-${stem}-notebook-v1${suffix}`,
    recovery: `kp.${stem}-notebook.v1${suffix}`,
    href: `/experiments/fraction-notebook/?notebook=${kind}&document=${id}`
  };
}
