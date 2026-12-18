import { assembleGuide, lessonPart, secondLook } from '../../../src/fraction-notebook/journey-author.ts';

const rooms = 'Two identical rooms have signed temperature deviations from a target. An ideal linear controller acts with no further disturbances. We examine equal deviations only.';

// Two meanings of the same product. Reuse the operands and the v3 resource,
// while keeping the time model explicit in each question.
const [hourly, continuous] = secondLook(lessonPart({
  id: 'hourly-update', purpose: 'Read the right side as the next state', needs: [], teaches: 'multiplier',
  assumptions: rooms + ' Once each hour, the next state is A times the current state. The entries of A are dimensionless.',
  model: { kind: 'matrix', view: 'equation', member: 'result', values: [-3,1,1,-3,1,1] },
  question: 'Both rooms start 1 degree too warm. Write +1 for one degree above target and −1 for one below. Once an hour the controller multiplies the pair of deviations by a matrix A with rows (−3, 1) and (1, −3). Each row adds to −2. Where are the rooms after one hour? After two?',
  hint: 'A negative deviation means cooler than the target. Start the second hour with the result of the first.',
  answer: 'After one hour both rooms are 2 degrees too cold. After two they are 4 degrees too warm. Write the common deviation as z. The rule is zₙ₊₁ = −2zₙ, so zₙ = (−2)ⁿ for this start. The sign alternates and the size doubles. A sends (1, 1) to −2 times itself. That makes (1, 1) an eigenvector and −2 its eigenvalue. The two rooms keep moving together.'
}), {
  id: 'continuous-rate', purpose: 'Read the right side as the current rate', needs: ['multiplier'], teaches: 'rate',
  assumptions: rooms + ' Time t is in hours. The entries of A now have units per hour. The controller acts continuously.',
  view: 'columns', member: 'column.1',
  question: 'A different controller uses those same four numbers continuously. Now A times the deviations gives their current rates of change in degrees per hour. Both rooms again start 1 degree too warm. Does a rate of −2 at the start mean they will cross the target?',
  hint: 'When the rooms are only half a degree too warm, how fast will they be cooling?',
  answer: 'At half a degree the rate is only −1 degree per hour. The closer you get, the slower the cooling. Since the two deviations stay equal, each satisfies dz/dt = −2z with t in hours. Try z(t) = e^(−2t). It starts at 1 and differentiating gives −2 times itself. After an hour about 0.135 degree remains. The temperature stays above the target and approaches it.'
});

const estimate = lessonPart({
  id: 'hold-rate', purpose: 'Try holding the rate fixed for fifteen minutes', needs: ['rate'], teaches: 'time-step',
  assumptions: rooms + ' This is a forward Euler approximation to the continuous controller. One step is ¼ hour.',
  model: { kind: 'matrix', view: 'equation', member: 'result', values: [0.25,0.25,0.25,0.25,1,1] },
  question: 'Suppose a simulator reads the rate once per quarter hour and holds it fixed until the next reading. How does its one-hour prediction compare with the continuous controller?',
  hint: 'Start at 1 and add ¼ of the initial hourly rate. Repeat with the new rate.',
  answer: 'The first step gives 1 + ¼(−2) = ½. Each step halves the deviation, so four give 1/16 degree. For the pair of rooms we keep the current values and add a quarter of the hourly rates. That gives the update matrix I + ¼A, where I leaves both values alone. During each step the simulator keeps cooling at the faster rate from the start of that step. It cools too far. The exact quarter-hour multiplier would be e^(−½).'
});

const test = lessonPart({
  id: 'which-clock', purpose: 'Which number would you ask for?', needs: ['time-step'], teaches: 'stability',
  assumptions: rooms + ' Compare a constant multiplier per step and a constant real rate coefficient per hour.',
  model: { kind: 'matrix', view: 'equation', member: 'result', values: [0,0.5,0.5,0,1,1] },
  question: 'A new controller has eigenvalue +½ for equal deviations. Someone says a positive value means the disturbance grows. What is the missing question?',
  hint: 'Ask for units. Does the product give the next deviation, or the rate at which it changes?',
  answer: 'As a multiplier, +½ halves the disturbance each step. As a rate coefficient, +½ per hour gives growth by e^(t/2). For a nonzero disturbance along one real eigenvector, repeated multiplication by m dies away exactly when |m| < 1. Continuous change at rate rz dies away exactly when r < 0. To judge other patterns in the rooms, we would have to examine those directions too.'
});

export default assembleGuide({
  id: 'stability', title: 'When does a disturbance die away?',
  introduction: 'Two controllers have the number −2 in their specifications. One settles a pair of rooms gently to the desired temperature. The other sends the temperature swinging farther and farther away. The difference is in what the clock means.'
}, [hourly, continuous, estimate, test]);
