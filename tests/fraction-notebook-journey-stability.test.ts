import test from 'node:test';
import assert from 'node:assert/strict';
import { authorJourney } from '../scripts/author-journey.ts';
import guide from '../content/authoring/journeys/stability.ts';
import evidence, { disturbance } from '../content/authoring/journeys/evidence/stability.ts';
import { resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { readPinned } from '../src/fraction-notebook/journey-transfer.ts';
import { createMatrixVectorRuntime } from '../src/math-resources/public-api.ts';

test('one actual product, two distinct time conventions and one invariant direction', async () => {
  const { route } = resolveJourney(guide);
  const [a,b] = route;
  assert.equal(a!.notebook, b!.notebook);
  assert.equal(a!.passage.at.resource, b!.passage.at.resource);
  assert.notEqual(a!.passage.at.nodeId, b!.passage.at.nodeId);
  assert.match(a!.passage.assumptions, /dimensionless/);
  assert.match(b!.passage.assumptions, /per hour/);
  assert.equal(evidence.eigenvalue, -2);
  for (const row of evidence.matrix) {
    const pair = '(' + row.join(', ').replaceAll('-', '−') + ')';
    assert.ok(a!.question.includes(pair));
    assert.equal(row[0] + row[1], evidence.eigenvalue);
  }
  assert.deepEqual(evidence.direction, [1,1]);
  assert.deepEqual(readPinned(JSON.parse(await authorJourney(['stability','--export']))).journey, guide);
  assert.deepEqual(JSON.parse(await authorJourney(['--evidence','stability'])), evidence);
  for (const [i,reading] of route.entries()) {
    const source = reading.notebook.matrixResources![0]!;
    const runtime = createMatrixVectorRuntime(source);
    try {
      const expected = i < 2 ? -2 : 0.5;
      assert.deepEqual(runtime.sample().result, [expected,expected]);
    } finally { runtime.dispose(); }
  }
});

test('compare a recurrence with the derivative and the exact one-hour flow, also below target', () => {
  for (const start of [-3,-0.25,0,0.2,1,4]) for (let n = 0; n < 12; n++) {
    const now = disturbance(start,n), next = disturbance(start,n+1);
    assert.equal(now.discrete, start*(-2)**n || 0);
    assert.equal(next.discrete, -2*now.discrete || 0);
    assert.ok(Math.abs(now.continuous - start / Math.exp(2*n)) < 1e-14);
    assert.ok(Math.abs(next.continuous-now.continuous*Math.exp(-2)) < 1e-14);
    const h = 1e-5;
    const f = (t: number) => start*Math.exp(-2*t);
    assert.ok(Math.abs(now.degreesPerHour! - (f(n+h)-f(n-h))/(2*h)) < 1e-8);
    if (start) {
      assert.equal(Math.sign(next.continuous), Math.sign(start));
      assert.ok(Math.abs(next.continuous) < Math.abs(now.continuous));
      assert.ok(Math.abs(next.discrete) > Math.abs(now.discrete));
    }
  }
  for (const t of [-1, 1.5, Infinity, 13]) assert.throws(() => disturbance(1,t), RangeError);
});

test('the held rate is a separate approximation with its own step size', () => {
  const [[a,b],[c,d]] = evidence.matrix;
  const update = resolveJourney(guide).route[2]!.notebook.matrixResources![0]!.matrix.entries;
  assert.deepEqual(update, [[1+a/4,b/4],[c/4,1+d/4]]);
  assert.equal((update[0][0]+update[0][1])**4, 1/16);
  assert.ok(1/16 < disturbance(1,1).continuous);
  let previous = Infinity;
  for (const steps of [4,8,16,32,64]) {
    const error = Math.abs((1-2/steps)**steps - Math.exp(-2));
    assert.ok(error < previous);
    previous = error;
  }
});
