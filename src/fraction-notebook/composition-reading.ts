import { objectReading } from './object-reading.ts';
import { createCompositionRuntime } from './composition-runtime.ts';
import { createCompositionNodeView, type CompositionViewOwner } from './composition-view.ts';

export const mountReading = objectReading('Composition', (initial, actions) => {
  const runtime = createCompositionRuntime(initial.compositionResources!);
  const owner: CompositionViewOwner = { ...actions, runtime };
  return {
    nodeViews: { compositionObject: node => createCompositionNodeView(node, owner, false) },
    update(next) { runtime.update(next.compositionResources!); },
    dispose() { runtime.dispose(); }
  };
});
