import type { MatrixBinding } from './matrix-reuse-data.ts';
import { editMatrixVectorDocument, type MatrixVectorDocument, type ResourceEdit } from '../math-resources/data-api.ts';
import type { EditorState } from 'prosemirror-state';

// Typed fields and reviewed number proposals share this edit. A derivation
// owns its local vector, while a transclusion owns neither operand.
export function matrixValueEdit(state: EditorState, resources: readonly MatrixVectorDocument[],
  bindings: readonly MatrixBinding[], id: string, edit: ResourceEdit) {
  const source = resources.find(d => d.id === id);
  if (!source) throw new Error('The matrix was removed.');
  const binding = bindings.find(b => b.resource === id);
  if (binding && (binding.kind === 'transclude' || edit.kind === 'matrix'))
    throw new Error('Edit the original source, or Copy to make independent mathematics.');
  const next = editMatrixVectorDocument(source, edit);
  return state.tr.setNodeAttribute(0, 'value', resources.map(old => old === source ? next : old));
}
