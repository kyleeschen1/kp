import test from 'node:test';
import assert from 'node:assert/strict';
import { authorJourney } from '../scripts/author-journey.ts';
import { compileExpression, differentiate, power, variable } from '../src/math/expression.ts';
import { createNotebookMathRuntime } from '../src/notebook/math-runtime.ts';
import { localReading } from '../src/math/authoring/plane-approximation.ts';
import { standard } from '../src/math/authoring/plane-map.ts';
import { createMatrixVectorRuntime } from '../src/math-resources/public-api.ts';
import { resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { prepareMathNotebook } from '../src/fraction-notebook/math-document.ts';
import { readPinned } from '../src/fraction-notebook/journey-transfer.ts';
import sensors from '../content/authoring/journeys/sensors.ts';
import derivative from '../content/authoring/journeys/derivative.ts';
import guide from '../content/authoring/journeys/jacobian.ts';

const { route } = resolveJourney(guide);
const reading = (id: string) => route.find(p => p.passage.id === id)!;
const bases = { input: standard, output: standard };

test('the guide reuses the exact four source pins, including the optional detour, across notebook families', async () => {
  const prior = [...sensors.guide.passages,...derivative.guide.passages];
  const shared = guide.guide.passages.filter(p => prior.some(other => other.id === p.id));
  assert.deepEqual(shared.map(p => p.id), ['two-sensors','square-tangent','square-remainder','signed-change']);
  for (const part of shared) assert.deepEqual(part, prior.find(p => p.id === part.id));
  const reopened = readPinned(JSON.parse(await authorJourney(['jacobian','--export'])));
  assert.deepEqual(reopened.journey, guide);
  for (const p of guide.guide.passages) {
    const data = JSON.parse(await authorJourney(['jacobian','--notebook',p.id]));
    const host = data.matrixResources ? 'matrix' : 'quadratic';
    assert.equal(prepareMathNotebook(host, data).notebook.id, p.at.notebookId);
  }
});

test('the original columns are the local meter response at rest, while the moved anchor has different columns', () => {
  for (const [id, at] of [['two-sensors', [0,0]], ['local-columns', [1,0]]] as const) {
    const source = reading(id).notebook.matrixResources![0]!;
    const product = createMatrixVectorRuntime(source);
    try {
      const { input, result } = product.sample();
      const r = localReading('quadratic', at, input, bases);
      assert.equal(r.status, 'projected');
      assert.deepEqual(r.matrix, source.matrix.entries);
      assert.deepEqual(result, r.linearChange);
      if (id === 'local-columns') {
        assert.deepEqual(result, [0,0.5]);
        assert.deepEqual(r.actual, [1,2.5625]);
        assert.deepEqual(r.error, [0,1/16]);
      }
    } finally { product.dispose(); }
  }
});

test('one bound on the error per unit of movement works for both starting settings and arbitrary signed nudges', () => {
  for (const at of [[0,0], [1,0]] as const) {
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) {
      const u = i/16, v = j/16, size = Math.abs(u) + Math.abs(v);
      const r = localReading('quadratic', at, [u,v], bases);
      assert.equal(r.status, 'projected');
      assert.deepEqual(r.error, [0,(u-v)**2]);
      if (size) assert.ok(r.error[1] / size <= size);
    }
  }
});

test('opposite perturbations really collide. The independent cubic comparison is strictly increasing through zero', () => {
  const gap = reading('quiet-direction'), slope = reading('flat-spot');
  const curve = createNotebookMathRuntime(gap.notebook.id), rate = createNotebookMathRuntime(slope.notebook.id);
  try {
    curve.update(gap.notebook.mathematics!);
    rate.update(slope.notebook.mathematics!);
    const residual = compileExpression(curve.expression(gap.evidence.resource));
    const modelRate = compileExpression(rate.expression(slope.evidence.resource));
    const cube = power(variable('x'), 3), evaluate = compileExpression(cube);
    const derivativeOfCube = compileExpression(differentiate(cube, 'x'));
    assert.equal(modelRate({ x: 0 }), 0);
    for (let i = 0; i < 20; i++) {
      const h = 2 ** -i;
      const one = localReading('quadratic', [0,0], [h,-h], bases);
      const two = localReading('quadratic', [0,0], [-h,h], bases);
      assert.equal(one.status, 'projected');
      assert.equal(two.status, 'projected');
      assert.deepEqual(one.actual, two.actual);
      assert.equal(one.actual[1], residual({ x: h }));
      assert.equal(one.actual[1], 4*h*h);
      assert.equal(derivativeOfCube({ x: h }), modelRate({ x: h }));
    }
    for (let a = -3; a <= 3; a += 0.25) for (let b = a+0.25; b <= 4; b += 0.25) {
      const diff = evaluate({ x: b }) - evaluate({ x: a });
      assert.equal(diff, (b-a)*((a+b/2)**2+3*b*b/4));
      assert.ok(diff > 0);
    }
  } finally { curve.dispose(); rate.dispose(); }
});
