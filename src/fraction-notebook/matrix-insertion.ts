import { Fragment, type Node as ProseNode } from 'prosemirror-model';
import { NodeSelection, type EditorState } from 'prosemirror-state';
import { closeHistory } from 'prosemirror-history';
import { newId } from '../notebook/model.ts';
import { createMatrixVectorDocument, editMatrixVectorDocument, readMatrixVectorDocument, parseResourceNumber,
  matrixFields, vectorFields, MathResourceGap, type MatrixField, type VectorField, type MathOccurrence } from '../math-resources/data-api.ts';
import { matrixResourcesIn, schema } from './schema.ts';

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

/** The dialog captures its insertion location before borrowing focus. Source,
 * occurrences and cells enter history together, or none of them do. */
export function captureMatrixInsertion(state: EditorState) {
  const $from = state.selection.$from;
  return { doc: state.doc, position: $from.depth ? $from.after(1) : state.selection.to };
}
export function matrixInsertionTransaction(state: EditorState, captured: { readonly doc: ProseNode; readonly position: number },
  inputs: MatrixInputs, views: readonly MatrixInsertView[]) {
  if (state.doc !== captured.doc) throw new MathResourceGap('stale-draft', 'notebook', 'The notebook changed. Reopen insertion.');
  if (state.doc.firstChild?.type.name !== 'matrixResources')
    throw new MathResourceGap('unsupported-host', 'notebook', 'Open a matrix notebook to insert a matrix.');
  const resources = matrixResourcesIn(state.doc);
  if (resources.length >= 16) throw new MathResourceGap('resource-limit', 'notebook', 'This notebook supports sixteen matrix resources.');
  const document = createInsertedMatrix(inputs, views);
  const cells = document.occurrences.map(occurrence => schema.node('matrixObject', {
    id: newId(), metadata: {}, resource: document.id, occurrence: occurrence.id, folded: false
  }));
  const position = Math.max(state.doc.firstChild.nodeSize, captured.position);
  const tr = closeHistory(state.tr).setNodeAttribute(0, 'value', [...resources, document]).insert(position, Fragment.fromArray(cells));
  return tr.setSelection(NodeSelection.create(tr.doc, position)).scrollIntoView();
}
