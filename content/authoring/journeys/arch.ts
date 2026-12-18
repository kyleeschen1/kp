import { assembleGuide, lessonPart } from '../../../src/fraction-notebook/journey-author.ts';

const setting = 'A model arch has height f(x) metres at signed distance x metres from a chalk mark. Use only the part above level ground. A paper strip is horizontal, with negligible thickness. Its ends may touch the arch.';

const sign = lessonPart({
  id: 'arch-width', purpose: 'Find the room at the height of the sign', needs: [], teaches: 'read-forms',
  assumptions: setting,
  model: { kind: 'quadratic', view: 'graph', values: [-1,2,3] },
  question: 'A model arch is four metres wide at the ground. You want a two-metre paper sign across it at a height of three metres. Measure x in metres from a chalk mark on the ground. The height in metres is −x² + 2x + 3. At x = 0 you are already at the right height. How far can you go along a level line before it meets the arch again? Will the sign fit?',
  hint: 'In the vertex form, the arch loses one metre of height when you move one metre either way from its highest point.',
  answer: 'It fits exactly, from x = 0 to x = 2. In the vertex form 4 − (x − 1)² the top is at (1, 4). Drop one metre and the square must equal 1, so you can go one metre each way. In the expanded form −x² + 2x + 3 the last number tells us why one end lands right over our chalk mark at x = 0. The factors in −(x + 1)(x − 3) give −1 and 3 where the arch meets the ground. That four-metre span answers a different question.'
});

const move = lessonPart({
  id: 'other-arch', purpose: 'What can a single measurement tell you?', needs: ['read-forms'], teaches: 'level-width',
  assumptions: setting,
  model: { kind: 'quadratic', view: 'graph', values: [-1,0,3] },
  question: 'A second arch has height −x² + 3 metres. It too is three metres high at the chalk mark. Can you hang the same two-metre sign at that height? If you can move the sign down, how high could it go?',
  hint: 'Where is the highest point this time? Imagine the two ends one metre either side of it.',
  answer: 'At height 3 this arch has room for a single point. The expanded form −x² + 3 already tells us the vertex, since subtracting a square can only lower the height. Its top is directly above the mark. At height 2, x² = 1, so the sign just fits from −1 to 1. Any higher and the opening is narrower. To find a width at any height, look for two inputs with that same output. The roots we usually read from the factors are the special case of height zero.'
});

export default assembleGuide({
  id: 'arch', title: 'What does each form of a quadratic reveal?',
  introduction: 'The sign is cut. Before you put up the ladder, check the width where the sign will hang. Treat the sign as a thin horizontal strip. Its ends may just touch. As you read, ask which form of the same quadratic makes each measurement easiest to see.'
}, [sign, move]);
