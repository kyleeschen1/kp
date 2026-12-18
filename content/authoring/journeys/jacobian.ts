import { assembleGuide, lessonPart } from '../../../src/fraction-notebook/journey-author.ts';
import { resolveJourney } from '../../../src/fraction-notebook/journey-compose.ts';
import { JourneyGap } from '../../../src/fraction-notebook/journey-address.ts';
import { localReading } from '../../../src/math/authoring/plane-approximation.ts';
import { standard } from '../../../src/math/authoring/plane-map.ts';
import { sumSensors } from './sensors.ts';
import derivative from './derivative.ts';

const calculus = resolveJourney(derivative).route;
const sail = calculus.find(r => r.passage.id === 'square-tangent');
const corner = calculus.find(r => r.passage.id === 'square-remainder');
if (!sail || !corner?.detour) throw new JourneyGap('missing-passage', 'Restore the square, its remainder and the signed change detour.');

const nudges = lessonPart({
  id: 'two-nudges', continues: 'two-sensors', purpose: 'Read a column as a response to one control', needs: ['same-output'], teaches: 'coordinate-change',
  assumptions: 'The mixer measures the sum and difference in that order. Both slider changes use the same units.',
  model: { kind: 'matrix', view: 'columns', member: 'column.0', values: [1,1,1,-1,0.1,-0.1] },
  question: 'Replace the second meter with one that reads voice minus guitar. Turn the voice up by 0.1 and the guitar down by 0.1. Which needle moves?',
  hint: 'Read down the first column for a unit of voice. Read down the second for a unit of guitar.',
  answer: 'The first needle stays put. The second rises by 0.2. Weight the two columns (1, 1) and (1, −1) by the two changes and add. A column answers “what if I move just this control?” A row tells one meter’s story. For a curved response, how much can this straight-line recipe miss? Think of the corner of a square sail.'
});

const rule = 'The two readings are F(x, y) = (x + y, x + y + (x − y)²), with real inputs and standard coordinates.';
const missed = lessonPart({
  id: 'quiet-direction', purpose: 'Listen again for the missing corner', needs: ['coordinate-change','quadratic-error'], teaches: 'first-order-loss',
  assumptions: rule + ' The graph shows the second reading along the indicated path.',
  model: { kind: 'quadratic', view: 'graph', values: [4,0,0] },
  question: 'Combine the two ideas. At the mixer the first meter reads x + y and the second reads x + y + (x − y)². Start at (0, 0). Move to (h, −h). Our original pair of sum meters would stay silent. Does this pair?',
  hint: 'The sum is zero. What happens to the difference before you square it?',
  answer: 'The first meter stays at zero. The second reads (2h)² = 4h². Plot that reading against h. At h = ½ it reads 1. At h = ¼ it reads ¼. Just like the missing corner, this contribution has zero slope at the start. The linear prediction misses it entirely.'
});

// The opening notebook is also the linearization at rest. An edit to
// either a sensor coefficient or the nonlinear rule must not sever that link.
const atRest = localReading('quadratic', [0,0], [1,-1], { input: standard, output: standard });
const meters = sumSensors.notebook.matrixResources?.find(d => d.id === sumSensors.passage.at.resource);
if (atRest.status !== 'projected' || JSON.stringify(atRest.matrix) !== JSON.stringify(meters?.matrix.entries))
  throw new JourneyGap('missing-premise', 'Reconcile the original sensor columns with the derivative at the origin.');

const atOne = localReading('quadratic', [1,0], [0.125,-0.125], { input: standard, output: standard });
if (atOne.status !== 'projected') throw new JourneyGap('missing-premise', atOne.repair);
const [row1, row2] = atOne.matrix;
const columns = lessonPart({
  id: 'local-columns', purpose: 'Why four numbers suffice for the first prediction', needs: ['first-order-loss'], teaches: 'jacobian',
  assumptions: rule + ' The matrix below describes changes at (1, 0).',
  model: { kind: 'matrix', view: 'columns', member: 'column.1',
    values: [row1![0]!,row1![1]!,row2![0]!,row2![1]!,...atOne.step] },
  question: 'At the origin, nudging x or y alone by h adds h to the first reading and h + h² to the second. Both first-order columns are (1, 1), just like the original sensors. If we start at (1, 0) instead, which columns should replace them?',
  hint: 'Start with a difference of 1. Compare (1 + h)² and (1 − h)² with 1. Which terms are proportional to h?',
  answer: 'The sum gains h either way. The square gains 2h + h² for voice and −2h + h² for guitar. Read off the terms proportional to h. They give the columns (1, 3) and (1, −1). Each entry is a partial derivative, the rate for one meter as one control moves. The resulting matrix is the Jacobian at (1, 0). With both nudges (u, v), the exact change is (u + v, 3u − v + (u − v)²). Weight the columns by u and v and add. All you miss is (u − v)². Measure the step by s = |u| + |v|. Since |u − v| ≤ s, the error is at most s². For s > 0 the error per unit of movement is at most s, which goes to zero as you shrink the step. For nudges (⅛, −⅛) the prediction (0, ½) falls short by 1/16 in the second reading.'
});

const challenge = lessonPart({
  id: 'flat-spot', purpose: 'What can a flat spot actually tell us?', needs: ['jacobian'], teaches: 'local-injectivity',
  assumptions: 'For the comparison g(t) = t³, the graph shows its derivative 3t². Both functions use real inputs.',
  model: { kind: 'quadratic', view: 'graph', values: [3,0,0] },
  question: 'At the origin our Jacobian lost a direction. We call that matrix singular. Does a singular derivative alone prove that different nearby inputs give the same output? Compare the mixer with g(t) = t³. Its slope is 3t². This is the quantity plotted.',
  hint: 'Try h and −h on the mixer path. Then ask whether two different real numbers can have the same cube.',
  answer: 'The mixer gives (0, 4h²) at both (h, −h) and (−h, h). Choose h as small and nonzero as you like. But the cube has zero slope at 0 and still distinguishes every pair of inputs. If a < b then b³ − a³ = (b − a)(a² + ab + b²) is positive, since the second factor is (a + b/2)² + 3b²/4. The Jacobian records what survives to first order. To decide what the actual meters keep, look at what was left out.'
});

export default assembleGuide({
  id: 'jacobian', title: 'Why is a Jacobian a matrix?',
  introduction: 'A mixing desk has two sliders and two meters. You want a small card that predicts how both needles will move when you nudge either slider. Can four numbers do that job? And when you move to a different setting, can you keep the same card?'
}, [sumSensors, nudges, sail, corner, missed, columns, challenge], [corner.detour]);
