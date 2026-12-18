import type { MathNotebookKind } from './math-document.ts';

// Both the notebook preview and an inspected passage mount the native family
// owner. Keep each renderer and its dependencies behind its own import.
export function loadMathReading(kind: MathNotebookKind) {
  switch (kind) {
    case 'matrix': return import('./matrix-reading.ts');
    case 'projection': return import('./projection-reading.ts');
    case 'composition': return import('./composition-reading.ts');
    case 'quadratic': return import('./quadratic-reading.ts');
  }
}
