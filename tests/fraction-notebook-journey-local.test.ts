import test from 'node:test';
import assert from 'node:assert/strict';
import { localReading } from '../src/math/authoring/plane-approximation.ts';
import { standard, skew, type Point } from '../src/math/authoring/plane-map.ts';
import { authorJourney } from '../scripts/author-journey.ts';
import evidence from '../content/authoring/journeys/evidence/jacobian.ts';

const bases = { input: standard, output: standard };
const origin: Point = [0,0];

test('at arbitrary anchors the affine change is exact and translation does not enter the Jacobian', () => {
  for (const x of [-2,0,0.5,3]) for (const y of [1,0,2]) for (const h of [-1,0,0.5]) {
    const r = localReading('affine', [x,y], [h,2*h], bases);
    assert.equal(r.status, 'projected');
    assert.deepEqual(r.start, [3+x+y,1+x-y]);
    assert.deepEqual(r.matrix, [[1,1],[1,-1]]);
    assert.deepEqual(r.linearChange, [3*h,h ? -h : 0]);
    assert.deepEqual(r.estimate, r.actual);
    assert.deepEqual(r.error, origin);
  }
});

test('the quadratic remainder shrinks by four on halving at singular and regular points, in either direction', async () => {
  for (const x of [-2,0,0.5,3]) for (const y of [1,0,0.5]) for (const h of [-1,0.25,0.5]) {
    const at: Point = [x,y];
    const full = localReading('quadratic', at, [h,-h], bases);
    const half = localReading('quadratic', at, [h/2,-h/2], bases);
    assert.equal(full.status, 'projected');
    assert.equal(half.status, 'projected');
    assert.deepEqual(full.matrix, [[1,1],[1+2*(x-y),1-2*(x-y)]]);
    assert.equal(full.determinant, 4*(y-x));
    assert.deepEqual(full.linearChange, [0, 4*(x-y)*h || 0]);
    assert.equal(full.actual[1], x+y+(x+h-y+h)**2);
    assert.deepEqual(full.error, [0,4*h*h]);
    assert.equal(full.error[1], 4*half.error[1]);
    assert.equal(full.remainder, full.error[1]);
    const along = localReading('quadratic', at, [h,h], bases);
    assert.equal(along.status, 'projected');
    assert.deepEqual(along.error, [0,0]);
  }
  assert.deepEqual(JSON.parse(await authorJourney(['--evidence','jacobian'])), evidence);
});

test('missing bases expose an actionable repair while leaving the linear map available', () => {
  for (const [selected, absent] of [[{}, ['domain-basis', 'codomain-basis']],
    [{ input: standard }, ['codomain-basis']], [{ output: standard }, ['domain-basis']]] as const) {
    const r = localReading('quadratic', origin, [1,-1], selected);
    assert.equal(r.status, 'repair-required');
    assert.equal(r.code, 'kp.calculus.basis-required');
    assert.deepEqual(r.missing, absent);
    assert.deepEqual(r.derivative.apply([1,-1]), [0,0]);
    assert.ok(!('matrix' in r));
  }
  const changed = localReading('quadratic', origin, [1,-1], { input: skew, output: skew });
  assert.equal(changed.status, 'projected');
  assert.deepEqual(changed.matrix, [[2,1],[0,0]]);
  assert.deepEqual(changed.linearChange, [0,0]);
  assert.deepEqual(changed.actual, [0,4]);
});

test('distinguish nearby coordinate addresses and reject a change too small to resolve', () => {
  const a = localReading('affine', [1.2,3], origin, bases);
  const b = localReading('affine', [1,2.3], origin, bases);
  assert.notEqual(a.compact.id, b.compact.id);
  assert.throws(() => localReading('quadratic', [1,1], [1e-10,-1e-10], bases), { code: 'arithmetic' });
  assert.throws(() => localReading('affine', origin, [Infinity,0], bases), { code: 'unsupported-point' });
});
