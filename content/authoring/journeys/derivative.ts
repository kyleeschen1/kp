import { assembleGuide, lessonPart } from '../../../src/fraction-notebook/journey-author.ts';

import { reviewRevisions } from '../../../src/fraction-notebook/journey-revision.ts';

const tangent = lessonPart({
  id: 'square-tangent', purpose: 'Price the extra fabric', needs: [], teaches: 'linear-estimate',
  assumptions: 'A square of side 1 metre grows by h metres on each side. Ignore seams and waste.',
  model: { kind: 'tangent', view: 'graph', values: [1, 0, 0, 1] },
  question: 'The side of a square sail grows from 1 metre to 1.5 metres. A friend budgets one extra square metre of cloth. Would you order more, less or exactly that much?',
  hint: 'Lay a strip half a metre wide along the top and another along the right. What goes in the corner?',
  answer: 'Add a strip half a metre wide to the top of the original sail and another to its right edge. Together they use one extra square metre. They leave a square corner half a metre on each side, so order another ¼ square metre. Call the side length x. Each strip adds one square metre per metre of extra width. Together they give the tangent its slope of 2. At x = 1.5 the line predicts a total area of 2 square metres. The sail covers 1.5² = 2.25. On the graph, look halfway from the contact dot to the right edge. The gap is the missing corner.'
});

export const remainder = lessonPart({
  id: 'square-remainder', continues: 'square-tangent', purpose: 'What if we halve the change?', needs: ['linear-estimate'], teaches: 'quadratic-error',
  assumptions: 'Write h for the change in side length, with 1 + h positive. The graph here plots the error against the step.',
  model: { kind: 'quadratic', view: 'graph', values: [1, 0, 0] },
  question: 'Try a strip only ¼ metre wide. Should the missing corner cost half as much as before? Call the extra width h. This time plot the missing area against h.',
  hint: 'How many of the new corners would fit in the old one?',
  answer: 'The new corner has half the width and half the height. Four of them fit in the old corner. The error drops from ¼ to 1/16 square metre. Expand the new area to check it yourself. (1 + h)² = 1 + 2h + h². The slope at 1 is 2, so the tangent keeps the starting area 1 and the change 2h. The exact remainder is h². For h ≠ 0 its size relative to the step is |h|. That ratio tends to zero. This is what makes the derivative useful for estimating small changes.',
  detour: 'signed-change'
});

export const accumulation = '/experiments/polynomial-accumulation/?case=linear&a=1&b=1.5&p=1';
const signed = lessonPart({
  id: 'signed-change', purpose: 'Add up a changing rate', needs: ['linear-estimate'], teaches: 'signed-change',
  assumptions: 'For f(x) = x² on the real line, adding the signed area under its rate 2x gives the change in f.',
  model: { kind: 'derivative', view: 'graph', values: [1, 0, 0] },
  question: 'Can we get the missing corner back by allowing the slope to grow along the way? Open ' + accumulation + ' and choose “Inspect the exact totals”. What is the signed integral?',
  hint: 'The reference plots x. Our rate is 2x, so double every contribution, including the negative ones.',
  answer: 'The area under x from 1 to 1.5 is a trapezoid with average height 1.25 and width 0.5. It gives 5/8. Double it for 2x to get 5/4, the full increase in area. Now try −1 to 1. The negative and positive contributions cancel. The square function ends where it started, even though it changed along the way.'
});

const straight = lessonPart({
  id: 'affine-cost', purpose: 'When is the estimate exact?', needs: ['quadratic-error'], teaches: 'affine-exact',
  assumptions: 'The fixed fee and the price per metre stay constant.',
  model: { kind: 'tangent', view: 'graph', values: [0, 2, 1, 1] },
  question: 'Now buy rope. The shop charges $1 to cut it and $2 per metre. At a length of 1 metre you use the slope to estimate the cost of 1.5 metres. Where is the gap?',
  hint: 'Compare the price of the first extra centimetre with the last.',
  answer: 'There is no gap. You pay $3 at 1 metre and $4 at 1.5 metres. The tangent and the price graph coincide. A fixed fee plus a constant rate gives an affine function. Its change is exactly 2h, even for a large step within the same pricing rule.'
});

const returnTrip = lessonPart({
  id: 'cloth-budget', purpose: 'Decide when the shortcut is safe', needs: ['quadratic-error', 'affine-exact'], teaches: 'tolerance',
  assumptions: 'Both square sails grow by the same amount. Allow at most 0.02 square metre of total error.',
  model: { kind: 'tangent', view: 'equation', values: [2, 0, 0, 1] },
  question: 'Back at the sailmaker, there are two identical sails of side 1 metre. The order allows 0.02 square metre for error in total. Can you use the tangent for a 10 cm increase? What about 20 cm?',
  hint: 'Count the corners again. Change centimetres to metres before squaring.',
  answer: 'For two sails the exact area is 2 + 4h + 2h². At 10 cm the missing area is 2 × 0.1² = 0.02 square metre, exactly the allowance. At 20 cm it is 0.08, four times the allowance. A slope tells us what to expect. A bound on the part it leaves out tells us when to trust it.'
});

const guide = assembleGuide({
  id: 'derivative', title: 'Why does a derivative give a good approximation?',
  introduction: 'A sailmaker can quote the cost of a small change before redrawing the pattern. How small does the change have to be? We can answer that by finding one missing piece of cloth.'
}, [tangent, remainder, straight, returnTrip], [signed]);

// In the default window the missing corner is only a few pixels tall.
// Narrow just the tangent view. The source graph keeps its original scale.
const framing = reviewRevisions(guide);
const windowChange = framing.compare({ ...tangent.notebook, cells: tangent.notebook.cells.map(c =>
  c.id === tangent.passage.at.nodeId ? { ...c, viewport: { x: [0, 2], y: [-0.25, 3] } } : c)
}, tangent.passage.at.digest);
export default framing.reviewed(windowChange, []);
