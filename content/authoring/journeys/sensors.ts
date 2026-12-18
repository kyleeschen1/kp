import { assembleGuide, lessonPart } from '../../../src/fraction-notebook/journey-author.ts';
import { collision } from './inverse.ts';

const model = 'At one instant x is the voice signal and y the guitar signal. Both are signed real numbers. Each sensor records a known linear combination.';

export const sumSensors = lessonPart({
  id: 'two-sensors', purpose: 'Can we turn down just the guitar?', needs: [], teaches: 'same-output',
  assumptions: model,
  model: { kind: 'matrix', view: 'columns', member: 'column.1', values: [1,1,1,1,2,1] },
  question: 'Call the voice signal x and the guitar signal y. Both can be positive or negative. Two sensors each record x + y. Both read 3. Did the singer contribute 2 and the guitar 1, or was it the other way around?',
  hint: 'Point to the column that describes one more unit of voice. Compare it with one more unit of guitar.',
  answer: 'Both stories fit. Take a unit from the guitar and give it to the voice. Neither reading changes. The two columns are identical because one more unit of either signal raises both readings by 1. But if you halve just the guitar, x + ½y would be 2.5 in the first story and 2 in the second. The recordings alone cannot tell you which mix to play.'
});

const hidden = collision('unheard-change', [1,1,1,1,1,2]);

const separate = lessonPart({
  id: 'difference-sensor', purpose: 'Change what the second sensor measures', needs: ['kernel'], teaches: 'separate-signals',
  assumptions: model,
  model: { kind: 'matrix', view: 'equation', member: '11', values: [1,1,1,-1,2,1] },
  question: 'Now the second sensor records voice minus guitar. The first reads 3 and the second reads 1. What can you do with these two numbers that you could not do before?',
  hint: 'Add the two readings. Listen for the part that cancels.',
  answer: 'Their sum is 4. In (x + y) + (x − y), the guitar cancels, leaving twice the voice. So x = 2. Subtract the second reading from the first and halve the result to get y = 1. Now you can play the quieter mix x + ½y = 2.5. A hidden change would now have to satisfy both Δx + Δy = 0 and Δx − Δy = 0. Only the zero change does.'
});

const almost = lessonPart({
  id: 'nearly-identical', purpose: 'Could you trust the recovered sound?', needs: ['separate-signals'], teaches: 'sensitivity',
  assumptions: model + ' Hold the first reading exact. Only the second reading changes.',
  model: { kind: 'matrix', view: 'equation', member: '11', values: [1,1,1,1.01,2,1] },
  question: 'Suppose the second sensor instead records x + 1.01y. With readings 3 and 3.01 you can still separate the signals. If it reports 3.02 instead, how much guitar will you infer?',
  hint: 'Subtract the first reading from the second. What fraction of the guitar signal survives?',
  answer: 'The difference is 0.01y. Divide by 0.01. The inferred guitar jumps from 1 to 2, and the inferred voice drops from 2 to 1. A change of just 0.01 in one reading changed each estimate by a whole unit. An inverse exists, yet a tiny measurement error can make it hard to use.'
});

const returnToMix = lessonPart({
  id: 'silent-channel', purpose: 'Return to the two columns', needs: ['sensitivity'], teaches: 'read-columns',
  assumptions: model,
  model: { kind: 'matrix', view: 'columns', member: 'column.0', values: [2,-1,1,2,1,2] },
  question: 'A new mixer records 2x − y and x + 2y. The first channel is silent at this instant. The second reads 5. Have we lost the voice?',
  hint: 'Silence in the first channel gives a relation between the signals. Substitute it into the second reading.',
  answer: 'Silence tells you y = 2x. The second reading then gives 5x = 5, so the voice is 1 and the guitar 2. Compare the columns (2, 1) and (−1, 2) with the identical columns (1, 1) we started with. Ask what change would be invisible to both sensors. A silent channel can still tell you something.'
});

export default assembleGuide({
  id: 'sensors', title: 'How can two sensors tell us only one thing?',
  introduction: 'The concert is over. You have two recordings and the guitar is drowning out the singer. Before trying to fix the mix, find out what the sensors kept. We can start with a single instant of sound.'
}, [sumSensors, hidden, separate, almost, returnToMix]);
