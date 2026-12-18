import { realDirections } from '../../../../src/math/authoring/plane-eigenvectors.ts';

export default {
  question: 'If the characteristic polynomial has the same root twice, can we still find two independent directions?',
  assumptions: 'Use real nonzero vectors. A line counts if the transformation sends it into itself, even if every point goes to zero.',
  examples: [
    realDirections('two-lines', [[2,1],[1,2]]),
    realDirections('every-line', [[2,0],[0,2]]),
    realDirections('one-line', [[2,1],[0,2]]),
    realDirections('quarter-turn', [[0,-1],[1,0]])
  ],
  reasoning: 'Compare the middle two matrices. Each has the repeated root 2. The scalar matrix doubles every vector. The extra 1 in the next matrix adds y to the first coordinate. For the output to be exactly twice the input, y has to vanish. We have only the horizontal line to work with.',
  limitation: 'The quarter turn has no real eigenvectors. Complex directions are outside this comparison.'
};
