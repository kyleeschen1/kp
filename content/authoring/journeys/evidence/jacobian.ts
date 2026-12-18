import { localReading } from '../../../../src/math/authoring/plane-approximation.ts';
import { standard } from '../../../../src/math/authoring/plane-map.ts';

const bases = { input: standard, output: standard };
const missing = localReading('quadratic', [0,0], [1,-1], {});
if (missing.status !== 'repair-required') throw new Error('Missing bases must remain visible.');

export default {
  question: 'If the first-order change is zero, what might a more precise sensor still detect?',
  rules: { affine: '(3 + x + y, 1 + x − y)', quadratic: '(x + y, x + y + (x − y)²)' },
  examples: [
    localReading('affine', [2,1], [0.5,-0.5], bases),
    ...[0.5,0.25,0.125].map(h => localReading('quadratic', [0,0], [h,-h], bases))
  ],
  reasoning: 'At the origin the two rows agree. A change (h, −h) keeps the sum fixed but changes the second reading by 4h². Halving h divides this error by four.',
  missingBasis: { status: missing.status, code: missing.code, missing: missing.missing, repair: missing.repair }
};
