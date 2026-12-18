import { resolveJourney } from '../../../../src/fraction-notebook/journey-compose.ts';
import { realDirections } from '../../../../src/math/authoring/plane-eigenvectors.ts';
import { planeMap, point } from '../../../../src/math/authoring/plane-map.ts';
import guide from '../stability.ts';

const { route } = resolveJourney(guide);
const first = route[0]!, next = route[1]!;
const source = first.notebook.matrixResources!.find(r => r.id === first.evidence.resource)!;
const matrix = source.matrix.entries;
const fixed = realDirections('rooms', matrix).pairs.find(p => p.vector[0] === 1 && p.vector[1] === 1);
if (!fixed || next.evidence.resource !== source.id || next.notebook !== first.notebook)
  throw new Error('Restore the two readings of the same controller and its equal-room direction.');

const controller = planeMap('rooms', matrix).map;
const lambda = fixed.value;

export function disturbance(initial: number, hours: number) {
  if (!Number.isFinite(initial) || Math.abs(initial) > 10 || !Number.isInteger(hours) || hours < 0 || hours > 12)
    throw new RangeError('Compare an equal initial deviation within ten degrees at whole hours from 0 to 12.');
  const discrete = initial * lambda ** hours;
  const continuous = initial * Math.exp(lambda * hours);
  let state = point(initial, initial);
  for (let i = 0; i < hours; i++) {
    const updated = controller.apply(state);
    state = point(updated[0]!, updated[1]!);
  }
  const rate = controller.apply(point(continuous, continuous));
  const agrees = (a: number, b: number) => Math.abs(a-b) <= 1e-12 * Math.max(1,Math.abs(b));
  if (!state.every(v => agrees(v, discrete)) || !rate.every(v => agrees(v, lambda * continuous)))
    throw new Error('The scalar prediction and matrix model disagree.');
  return { hours, discrete: discrete || 0, continuous, degreesPerHour: rate[0] };
}

export default {
  question: guide.guide.title, direction: fixed.vector, eigenvalue: lambda, matrix, source: first.passage.at,
  perStep: 'One multiplication per hour', rate: 'The product is the instantaneous rate per hour',
  perturbations: [1, -0.25, 0].map(initial => ({
    initial, samples: [0,1,2,3,4].map(hours => disturbance(initial,hours))
  })),
  limitation: 'Both rules leave this line invariant. The comparison only covers disturbances along this line.'
};
