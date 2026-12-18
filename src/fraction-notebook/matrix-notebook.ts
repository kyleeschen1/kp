import fixture from '../../content/notebooks/matrix-object-exemplar.json';
import { prepareMathNotebook } from './math-document.ts';
export { createMatrixExtension as createMathematicalExtension } from './matrix-controller.ts';
export const kind = 'matrix';
export const { notebook: seed } = prepareMathNotebook(kind, fixture);
export { freshMatrixNotebook } from './matrix-notebook-identity.ts';
export function prepare(value: unknown) { return prepareMathNotebook(kind, value); }
