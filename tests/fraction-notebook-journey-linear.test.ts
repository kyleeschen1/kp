import test from 'node:test';
import assert from 'node:assert/strict';
import { applyKpMatrixRepresentation } from '../src/math/algebra/matrix-representation.ts';
import { plane, planeBasis, planeMap, planeRows, point, standard, skew, type Point } from '../src/math/authoring/plane-map.ts';
import { authorJourney } from '../scripts/author-journey.ts';
import { createMatrixVectorRuntime } from '../src/math-resources/public-api.ts';
import inverse from '../content/authoring/journeys/inverse.ts';
import evidence from '../content/authoring/journeys/evidence/linear.ts';

const eq = plane.vectors.equality.equals;
test('the same cancellation product agrees with the notebook evaluator, including its selected revision', async () => {
  const source = inverse.guide.passages.find(p => p.id === 'cancellation')!.at;
  const notebook = inverse.notebooks.find(d => d.id === source.notebookId)!;
  const document = notebook.matrixResources!.find(d => d.id === source.resource)!;
  const runtime = createMatrixVectorRuntime(document);
  try {
    const record = evidence.examples[0]!;
    assert.deepEqual(record.rows, document.matrix.entries);
    assert.deepEqual(record.point, runtime.sample().input);
    assert.deepEqual(record.output, runtime.sample().result);
    assert.deepEqual(record.recovery, { kind: 'unique', input: [1, 2] });
    assert.deepEqual(record.inSkewBasis.rows, [[1,-1],[2,3]]);
  } finally { runtime.dispose(); }
  assert.deepEqual(evidence.examples.map(e => e.rank), [2,1,0]);
  assert.deepEqual(evidence.examples.slice(1).map(e => e.collision?.proof), ['lost-difference','lost-difference']);
  assert.match(await authorJourney(['--evidence']), /\blinear\b/);
  assert.deepEqual(JSON.parse(await authorJourney(['--evidence','linear'])), JSON.parse(JSON.stringify(evidence)));
  await assert.rejects(authorJourney(['--evidence','../inverse']), { code: 'missing-passage' });
});

test('an unreachable point stays distinct from an entire solution line or plane, including vanishing rows or columns', () => {
  const zero = planeMap('zero', [[0,0],[0,0]]);
  assert.equal(zero.recover([0,1]).kind, 'unreachable');
  assert.deepEqual(zero.recover([0,0]), { kind: 'plane' });
  for (const rows of [[[0,0],[0,3]], [[0,0],[1,2]], [[0,1],[0,3]], [[1,2],[2,4]]] as const) {
    const model = planeMap('rank-one', rows);
    assert.equal(model.recover([1,1]).kind, 'unreachable');
    const reached = model.map.apply([2,-1]);
    const family = model.recover([reached[0]!, reached[1]!]);
    assert.equal(family.kind, 'line');
    assert.ok(eq(model.map.apply(family.input), reached));
    assert.ok(eq(model.map.apply(family.direction), [0,0]));
  }
});

test('all 625 small integer maps recover or exhibit an actual collision, in both directions of each basis change', () => {
  const entries = [-2,-1,0,1,2];
  const beta = planeBasis('thirds', [[2,1],[1,2]]);
  let total = 0;
  for (const a of entries) for (const b of entries) for (const c of entries) for (const d of entries) {
    const model = planeMap('test.' + total++, [[a,b],[c,d]]);
    const basisPairs = [[standard,skew],[skew,standard],[skew,skew],[standard,beta],[beta,standard]] as const;
    const matrices = basisPairs.map(pair => model.represent(...pair));
    for (const x of [-2, 0, 3]) for (const y of [-1, 0, 1]) {
      const v: Point = [x,y], output = point(a*x+b*y,c*x+d*y);
      assert.ok(eq(model.map.apply(v), output));
      const solution = model.recover(output);
      if (solution.kind === 'unique') {
        assert.equal(model.rank, 2);
        assert.ok(eq(solution.input, v));
        assert.equal(model.direction, undefined);
      } else {
        assert.ok(solution.kind === 'line' || solution.kind === 'plane');
        const direction = model.direction!;
        const other = point(x+direction[0],y+direction[1]);
        assert.ok(!eq(v, other));
        assert.ok(eq(model.map.apply(other), output));
        if (solution.kind === 'line') assert.ok(eq(model.map.apply(solution.input), output));
      }
      for (const rep of matrices) {
        assert.ok(eq(rep.domainBasis.fromCoordinates(rep.domainBasis.coordinates(v)), v));
        assert.ok(eq(applyKpMatrixRepresentation(rep, v), output));
      }
    }
  }
  assert.equal(total, 625);
});

test('reject dependent and misshapen bases and inputs beyond the exact rank boundary', () => {
  for (const columns of [[[1,1],[2,2]], [[0,0],[1,0]], [[1,1],[1,1]]] as const)
    assert.throws(() => planeBasis('invalid', columns), { code: 'dependent-basis' });
  for (const raw of [[], null, [[0,0],[1]], [[1,0],[1,0.001]], [[11,0],[0,-2]], [[NaN,0],[0,1]], [[1,2],[3,4],[0,0]]])
    assert.throws(() => planeRows(raw), { code: 'unsupported-matrix' });
  const values: [[number,number],[number,number]] = [[10,9],[9,8]];
  const map = planeMap('near', values);
  values[0][0] = 0;
  assert.equal(map.determinant, -1);
  assert.deepEqual(map.recover([19,17]), { kind: 'unique', input: [1,1] });
  assert.throws(() => map.recover([0.5,0]), { code: 'unsupported-point' });
});
