import { objectReading } from './object-reading.ts';
import { createNotebookMathRuntime } from '../notebook/math-runtime.ts';
import { createMathNodeView, type MathViewOwner } from './math-view.ts';

export const mountReading = objectReading('Mathematical', (initial, actions) => {
  const runtime = createNotebookMathRuntime(initial.id);
  runtime.update(initial.mathematics!);
  const owner: MathViewOwner = { ...actions, runtime, coefficient() {}, tangent() {}, cancelPreview() {} };
  return {
    nodeViews: { mathObject: node => createMathNodeView(node, owner, false) },
    update(next) { runtime.update(next.mathematics!); },
    dispose() { runtime.dispose(); }
  };
});
