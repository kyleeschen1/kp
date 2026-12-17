import { prepareProjection } from '../projection-explanation/model.ts';
import { readProjectionResources, validProjectionDraft, type ProjectionResource } from '../projection-explanation/resource.ts';
import { coordinateRuntime } from './admitted-runtime.ts';

export function createProjectionRuntime(initial: readonly ProjectionResource[]) {
  return coordinateRuntime(initial, {
    read: readProjectionResources, valid: validProjectionDraft, prepare: prepareProjection,
    closed: 'The projection notebook has closed.',
    missing: 'Restore the vector pair referenced by this view.'
  });
}
export type ProjectionRuntime = ReturnType<typeof createProjectionRuntime>;
