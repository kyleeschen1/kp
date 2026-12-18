// Short worked inputs only. Results come from the notebook evaluators.
export const examples = {
  matrix: { fields: 'a00,a01,a10,a11,x,y', values: '2,-1,1,2,1,2',
    question: 'Why does the result point straight up?', revisit: 'Set y to -2. Which contributions now reinforce?' },
  projection: { fields: 'ax,ay,bx,by', values: '4,2,1,1',
    question: 'How much of a lies along b?', revisit: 'Set b to (1,-2). What happens to the parallel part?' },
  composition: { fields: 'a00,a01,a10,a11,b00,b01,b10,b11', values: '1,1,0,1,2,0,0,1',
    question: 'Why does order matter?', revisit: 'Which measurement survives exchanging A and B?' },
  quadratic: { fields: 'a,b,c', values: '1,-2,-3',
    question: 'Where does the curve cross the axis?', revisit: 'Change c to 1. What becomes of the two roots?' },
  derivative: { fields: 'a,b,c', values: '2,3,-4',
    question: 'How does slope depend on x?', revisit: 'Change c. Which graph stays fixed?' },
  tangent: { fields: 'a,b,c,at', values: '1,0,1,-1',
    question: 'Where does the line touch the parabola?', revisit: 'Move the contact point to 2. What changes?' }
} as const;
export type ExampleKind = keyof typeof examples;
