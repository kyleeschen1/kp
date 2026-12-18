import fixture from '../../content/notebooks/projection-object-exemplar.json';
import { prepareMathNotebook } from './math-document.ts';
export { createProjectionExtension as createMathematicalExtension } from './projection-controller.ts';
export const kind = 'projection';
export const { notebook: seed } = prepareMathNotebook(kind, fixture);
export function prepare(value: unknown) { return prepareMathNotebook(kind, value); }
