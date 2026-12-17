import { prepareComposition } from '../composition-explanation/model.ts';
import { readCompositionResources, validCompositionDraft, type CompositionResource } from '../composition-explanation/resource.ts';
import { coordinateRuntime } from './admitted-runtime.ts';

export function createCompositionRuntime(initial: readonly CompositionResource[]) {
  return coordinateRuntime(initial, {
    read: readCompositionResources, valid: validCompositionDraft, prepare: prepareComposition,
    closed: 'The composition notebook has closed.',
    missing: 'Restore the matrix pair referenced by this view.'
  });
}
export type CompositionRuntime = ReturnType<typeof createCompositionRuntime>;
