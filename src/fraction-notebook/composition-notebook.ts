import fixture from '../../content/notebooks/composition-object-exemplar.json';
import { prepareMathNotebook } from './math-document.ts';
export { createCompositionExtension as createMathematicalExtension } from './composition-controller.ts';
export const kind = 'composition';
export const { notebook: seed } = prepareMathNotebook(kind, fixture);
export function prepare(value: unknown) { return prepareMathNotebook(kind, value); }
