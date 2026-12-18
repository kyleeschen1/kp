import { Fragment, type Node as ProseNode } from 'prosemirror-model';
import { NodeSelection, type EditorState } from 'prosemirror-state';
import { closeHistory } from 'prosemirror-history';
import { newId } from '../notebook/model.ts';
import { MathResourceGap } from '../math-resources/data-api.ts';
import { matrixResourcesIn, schema } from './schema.ts';
import { createInsertedMatrix, type MatrixInputs, type MatrixInsertView } from './matrix-source.ts';
export { createInsertedMatrix, defaultMatrixInputs, type MatrixInputs, type MatrixInsertView } from './matrix-source.ts';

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
