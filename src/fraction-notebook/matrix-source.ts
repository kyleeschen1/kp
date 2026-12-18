import { newId } from '../notebook/model.ts';
import { createMatrixVectorDocument, editMatrixVectorDocument, readMatrixVectorDocument, parseResourceNumber,
  matrixFields, vectorFields, MathResourceGap, type MatrixField, type VectorField, type MathOccurrence } from '../math-resources/data-api.ts';

export type MatrixInputs = Readonly<Record<MatrixField | VectorField, string>>;
export type MatrixInsertView = MathOccurrence['view'];
export const defaultMatrixInputs: MatrixInputs = { a00: '2', a01: '-1', a10: '1', a11: '2', x: '1', y: '2' };
export function createInsertedMatrix(inputs: MatrixInputs, views: readonly MatrixInsertView[]) {
  for (const field of [...matrixFields, ...vectorFields]) {
    if (typeof inputs[field] !== 'string' || inputs[field].length > 32 || parseResourceNumber(inputs[field]) === undefined)
      throw new MathResourceGap('incomplete-input', field, 'Enter a decimal number from −10 to 10.');
  }
  if (!views.includes('equation') || views.length > 3 || new Set(views).size !== views.length
      || views.some(view => !['equation', 'graph', 'columns'].includes(view)))
    throw new MathResourceGap('unsupported-view', 'views', 'Keep inputs, with optional graph and column explanation.');
  let document = createMatrixVectorDocument();
  for (const field of matrixFields) document = editMatrixVectorDocument(document, { kind: 'matrix', field, text: inputs[field] });
  for (const field of vectorFields) document = editMatrixVectorDocument(document, { kind: 'vector', field, text: inputs[field] });
  return readMatrixVectorDocument({ ...document, occurrences: views.map(view => ({ id: newId(), resource: document.result.id, view, extent: 5 })) });
}
