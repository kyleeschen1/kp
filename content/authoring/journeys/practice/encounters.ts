import { practice } from '../../../../src/fraction-notebook/journey-practice.ts';
import type { Encounter } from '../../../../src/fraction-notebook/journey-attempts.ts';
import inverse from '../inverse.ts';
import derivative from '../derivative.ts';

const pairs = {
  recovery: { guide: inverse, prediction: 'cancellation', contrast: 'new-map' },
  approximation: { guide: derivative, prediction: 'square-tangent', contrast: 'cloth-budget' }
};

export function encounter(topic: keyof typeof pairs, mode: Encounter) {
  const pair = pairs[topic];
  return practice(pair.guide, pair[mode], mode);
}
