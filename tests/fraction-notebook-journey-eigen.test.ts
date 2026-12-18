import test from 'node:test';
import assert from 'node:assert/strict';
import { authorJourney } from '../scripts/author-journey.ts';
import examples from '../content/authoring/journeys/evidence/eigen.ts';
import { planeMap, skew } from '../src/math/authoring/plane-map.ts';
import { realDirections } from '../src/math/authoring/plane-eigenvectors.ts';
import { kpEigenvectorAttentionalFixture as fixed, isKpEigenvectorFor } from '../src/tutorial/eigenvector-attentional-surface/eigenvector-math.ts';

test('the fixed transformation and persistent direction agree without modifying the tutorial', async () => {
  const result = realDirections('original', fixed.transformation.matrix);
  assert.equal(result.kind, 'distinct');
  assert.deepEqual(result.polynomial, { leading: 1, linear: -4, constant: 3, discriminant: 4 });
  const pair = result.pairs.find(p => p.value === fixed.persistentVector.eigenvalue)!;
  assert.deepEqual(pair.vector, fixed.persistentVector.coordinates);
  assert.deepEqual(pair.image, fixed.persistentVector.image);
  assert.ok(isKpEigenvectorFor(result.rows, pair.vector, pair.value));
  assert.deepEqual(JSON.parse(await authorJourney(['--evidence','eigen'])), examples);
});

test('the same polynomial can describe one direction or every direction, and the real field matters', () => {
  const [distinct, scalar, defective, turn] = examples.examples;
  assert.deepEqual(scalar!.polynomial, defective!.polynomial);
  assert.deepEqual(examples.examples.map(e => e.kind), ['distinct','scalar','defective','no-real-directions']);
  assert.deepEqual(examples.examples.map(e => e.diagonalizable), [true,true,false,false]);
  assert.equal(distinct!.pairs.length, 2);
  assert.ok(isKpEigenvectorFor(scalar!.rows, [2,5], 2));
  assert.ok(!isKpEigenvectorFor(defective!.rows, [2,5], 2));
  assert.equal(turn!.polynomial.discriminant, -4);
  assert.deepEqual(turn!.pairs, []);
  const zero = realDirections('zero', [[0,0],[0,0]]);
  assert.equal(zero.kind, 'scalar');
  assert.equal(zero.pairs.length, 2);
  assert.ok(!isKpEigenvectorFor(zero.rows, [0,0], 0));
});

test('directions survive a skew basis, including irrational eigenvalues and a zero first row', () => {
  for (const rows of [[[0,2],[1,0]], [[3,0],[0,1]], [[2,1],[1,2]], [[2,0],[-1,2]], [[1,1],[1,1]]] as const) {
    const result = realDirections('basis', rows);
    const transformed = planeMap('basis', rows).represent(skew, skew).rows;
    for (const { vector, value } of result.pairs) {
      const v = skew.coordinates(vector);
      for (const [i, row] of transformed.entries())
        assert.ok(Math.abs(row[0]!*v[0]! + row[1]!*v[1]! - value*v[i]!) < 1e-12);
    }
  }
});

const exhaustive = process.argv.includes('--exhaustive');
test('each bounded matrix classification agrees with a separate discriminant and eigenpair calculation', t => {
  const range = exhaustive ? Array.from({ length: 21 }, (_, i) => i-10) : [-10,-2,-1,0,1,2,10];
  const counts = { distinct: 0, scalar: 0, defective: 0, 'no-real-directions': 0 };
  let largest = 0;
  for (const a of range) for (const b of range) for (const c of range) for (const d of range) {
    const result = realDirections('comparison', [[a,b],[c,d]]);
    const discriminant = (a-d)**2 + 4*b*c;
    assert.equal(result.polynomial.discriminant, discriminant);
    assert.equal(result.kind, discriminant < 0 ? 'no-real-directions' : discriminant > 0 ? 'distinct'
      : a === d && b === 0 && c === 0 ? 'scalar' : 'defective');
    counts[result.kind]++;
    for (const { value: v, vector: [x,y] } of result.pairs) {
      assert.ok(x !== 0 || y !== 0);
      largest = Math.max(largest, Math.abs((a-v)*(d-v)-b*c), Math.abs((a-v)*x+b*y), Math.abs(c*x+(d-v)*y));
    }
    if (result.diagonalizable) {
      const [{ vector: u }, { vector: v }] = result.pairs;
      assert.ok(Math.abs(u[0]*v[1] - u[1]*v[0]) > 1e-10);
    }
  }
  assert.ok(largest < 1e-10);
  assert.equal(counts.scalar, range.length);
  assert.equal(Object.values(counts).reduce((a,b) => a+b), range.length**4);
  t.diagnostic(JSON.stringify({ counts, largest }));
});
