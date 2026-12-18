import { objectReading } from './object-reading.ts';
import { createMatrixNotebookRuntime } from './matrix-runtime.ts';
import { createMatrixNodeView, type MatrixViewOwner } from './matrix-view.ts';

export const mountReading = objectReading('Matrix', (initial, actions) => {
  let notebook = initial;
  const runtime = createMatrixNotebookRuntime(initial.matrixResources!);
  const owner: MatrixViewOwner = { ...actions, runtime,
    details(id) {
      return { note: notebook.matrixNotes?.find(n => n.resource === id), binding: notebook.matrixBindings?.find(b => b.resource === id) };
    }
  };
  return {
    nodeViews: { matrixObject: node => createMatrixNodeView(node, owner, false) },
    update(next) { runtime.update(next.matrixResources!); notebook = next; },
    dispose() { runtime.dispose(); }
  };
});
