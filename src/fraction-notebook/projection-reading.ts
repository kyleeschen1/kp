import { objectReading } from './object-reading.ts';
import { createProjectionRuntime } from './projection-runtime.ts';
import { createProjectionNodeView, type ProjectionViewOwner } from './projection-view.ts';

export const mountReading = objectReading('Projection', (initial, actions) => {
  const runtime = createProjectionRuntime(initial.projectionResources!);
  const owner: ProjectionViewOwner = { ...actions, runtime };
  return {
    nodeViews: { projectionObject: node => createProjectionNodeView(node, owner, false) },
    update(next) { runtime.update(next.projectionResources!); },
    dispose() { runtime.dispose(); }
  };
});
