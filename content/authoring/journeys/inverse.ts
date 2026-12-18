import { assembleGuide, lessonPart, secondLook } from '../../../src/fraction-notebook/journey-author.ts';

const plane = 'A fixed linear map from the real plane to the real plane.';

// Keep the two directions of the argument together when the example changes.
export function collision(id: string, values: readonly [number, number, number, number, number, number]) {
  return lessonPart({
    id, purpose: 'Look at what changed between two inputs', needs: ['same-output'], teaches: 'kernel', assumptions: plane,
    model: { kind: 'matrix', view: 'equation', member: 'input', values },
    question: 'Two different inputs u and v have the same output. Call the matrix A, so Au = Av. How could you produce a third input with that output without guessing?',
    hint: 'Subtract the inputs. What must the matrix do to that difference?',
    answer: 'Take the step from v to u, then take that same step again. Why does this work? Write d = u − v. A matrix acts linearly, so Ad = Au − Av = 0. Any multiple of that step works too. A(v + td) = Av for any real t. We took t = 2. The changes that go undetected form the kernel of A. This works both ways. A repeated output gives a nonzero change in the kernel, and any such change gives a repeated output.'
  });
}

const stretch = lessonPart({
  id: 'stretch', purpose: 'Undo a stretch', assumptions: plane, needs: [], teaches: 'undo',
  model: { kind: 'matrix', view: 'graph', member: 'result', values: [2, 0, 0, 1, 1, 2] },
  question: 'Imagine a map drawn on rubber graph paper. Stretch it to twice its width, keeping the vertical axis fixed. A dot is now at (2, 2). Where did it start?',
  hint: 'Which coordinate changed? Which one can you read straight off the page?',
  answer: 'It started at (1, 2). To undo the stretch for any dot, halve its horizontal coordinate and keep its height. One rule takes every output back to its original input. That is what an inverse has to do.'
});

const collapse = lessonPart({
  id: 'collapse', purpose: 'When the width reaches zero', assumptions: plane, needs: ['undo'], teaches: 'same-output',
  model: { kind: 'matrix', view: 'graph', member: 'result', values: [0, 0, 0, 1, 1, 2] },
  question: 'Now press the paper flat against the vertical axis. A single dot remains at (0, 2). Where could it have started? Try to name all the possibilities before looking.',
  hint: 'Move the dot sideways before pressing. Try (1, 2), then (−1, 2).', detour: 'projection',
  answer: 'Every point on the horizontal line y = 2 lands at (0, 2). The rule (x, y) ↦ (0, y) kept the height and lost the entire horizontal coordinate. An inverse at (0, 2) would have to return both (1, 2) and (−1, 2). A function has to give one answer.'
});

const projection = lessonPart({
  id: 'projection', purpose: 'What does the shadow keep?', assumptions: 'Perpendicular projection onto the vertical axis.',
  needs: [], teaches: 'vertical-projection',
  model: { kind: 'projection', view: 'explanation', values: [-1, 2, 0, 1] },
  question: 'Imagine a light shining horizontally onto the vertical axis. Where does the tip of a = (−1, 2) cast its shadow? Here b = (0, 1) points along that axis.',
  hint: 'Follow a horizontal line from the tip of a until it meets the axis.',
  answer: 'The shadow ends at (0, 2). So does the shadow of (1, 2). A projection records the part along a chosen direction. Return to the dot and ask which part of its starting position the shadow cannot tell you.'
});

const [invisible, rank] = secondLook(collision('invisible-change', [0, 0, 0, 1, -1, 2]), {
  id: 'area', purpose: 'What can never come out?', assumptions: plane, needs: ['kernel'], teaches: 'area-test',
  view: 'equation', member: 'column.0',
  question: 'If (0, 2) has infinitely many possible origins, how many does (1, 2) have? The columns tell us where two unit steps land. A step right becomes (0, 0). A step up stays (0, 1).',
  hint: 'Can any combination of (0, 0) and (0, 1) reach a point off the vertical axis?',
  answer: 'None. Both columns have zero horizontal component. The rank counts how many independent directions survive. Here it is one. A unit square collapses to a segment. In the plane, the determinant measures the signed area spanned by the columns. Zero area means some direction vanished. Reachable points then have infinitely many origins and the rest have none. With nonzero area, the two columns span the plane independently, giving exactly one origin for every point.'
});

const [cancellation, solve] = secondLook(lessonPart({
  id: 'cancellation', purpose: 'A zero that can fool us', assumptions: plane, needs: ['area-test'], teaches: 'recover',
  model: { kind: 'matrix', view: 'columns', member: 'column.1', values: [2, -1, 1, 2, 1, 2] },
  question: 'A different matrix sends (1, 2) straight up to (0, 5). Its columns are (2, 1) and (−1, 2). Did it lose the horizontal coordinate again?',
  hint: 'Distinguish a zero in this particular answer from a change in input that always goes undetected.',
  answer: 'The first column contributes 2 horizontally and two copies of the second contribute −2. They cancel for this input. But the column area is 2 × 2 − (−1) × 1 = 5. No direction has vanished. You can recover both coordinates even though one output coordinate is zero.',
  detour: 'solve'
}), {
  id: 'solve', purpose: 'How do we get the input back?', assumptions: plane, needs: ['area-test'], teaches: 'solve',
  view: 'equation', member: 'result',
  question: 'Write the output as (p, q). Then p = 2x − y and q = x + 2y. What combination of p and q makes y disappear?',
  hint: 'The coefficients of y are −1 and 2. Try two copies of the first equation and one of the second.',
  answer: '2p + q = 5x. Similarly, 2q − p = 5y. Divide both by 5 to recover x and y. At (0, 5) this gives (1, 2). The 5 we divide by is the very same determinant. For a collapsed square this division would be impossible.'
});

const challenge = lessonPart({
  id: 'new-map', purpose: 'Try a different map', assumptions: plane, needs: ['recover', 'kernel'], teaches: 'collision-test',
  model: { kind: 'matrix', view: 'equation', member: 'input', values: [1, 2, 2, 4, 1, 0] },
  question: 'This time (x, y) goes to (x + 2y, 2x + 4y). A friend insists they put in (1, 0) because they got (1, 2). Can you give a different input or prove that they must be right?',
  hint: 'Increase y by one. How much would you need to change x to keep the first output fixed?',
  answer: 'Try (−1, 1). It also gives (1, 2). The second reading is twice the first, so it adds no information. Every input (1 − 2t, t) works. When you wonder whether you can undo a map, ask what you could change without anyone seeing it in the result.'
});

export const inverse = assembleGuide({
  id: 'inverse', title: 'Why don’t some matrices have inverses?',
  introduction: 'I multiplied a number by three and got twelve. What did I start with? Now I multiplied a number by zero and got zero. What could I have started with? Keep that second question in mind as we move from numbers to points.'
}, [stretch, collapse, invisible, rank, cancellation, challenge], [projection, solve]);

export default inverse;
