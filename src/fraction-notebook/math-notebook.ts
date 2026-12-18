import fixture from '../../content/notebooks/math-object-exemplar.json';
import { prepareMathNotebook } from './math-document.ts';
export { createMathematicalExtension } from './math-controller.ts';
export const kind = 'quadratic';
export const { notebook: seed } = prepareMathNotebook(kind, fixture);
export function prepare(value: unknown) { return prepareMathNotebook(kind, value); }
