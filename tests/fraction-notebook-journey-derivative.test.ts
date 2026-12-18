import test from 'node:test';
import assert from 'node:assert/strict';
import guide, { accumulation } from '../content/authoring/journeys/derivative.ts';
import { authorJourney, loadGuide } from '../scripts/author-journey.ts';
import { prepareMathNotebook } from '../src/fraction-notebook/math-document.ts';
import { readPinned } from '../src/fraction-notebook/journey-transfer.ts';
import { createNotebookMathRuntime } from '../src/notebook/math-runtime.ts';
import { compileExpression } from '../src/math/expression.ts';
import { exactText, readAccumulationUrl, sampleAccumulation } from '../src/math/authoring/polynomial-accumulation.ts';

test('the second guide is discoverable, portable and readable without its optional calculus detour', async () => {
  const { route, journey } = await loadGuide('derivative');
  assert.deepEqual(journey, guide);
  assert.equal(route.length, 4);
  const linear = await authorJourney(['derivative']);
  assert.match(linear, /missing corner/);
  assert.ok(!linear.includes(accumulation));
  assert.ok(route[1]!.detour!.question.includes(accumulation));
  assert.deepEqual(readPinned(JSON.parse(await authorJourney(['derivative', '--export']))).journey, guide);
  for (const p of guide.guide.passages) {
    const raw: unknown = JSON.parse(await authorJourney(['derivative', '--notebook', p.id]));
    assert.equal(prepareMathNotebook('quadratic', raw).notebook.id, p.at.notebookId);
  }
});

test('the tangent leaves exactly the missing corner, with zero remainder for the affine comparison', async () => {
  for (const reading of (await loadGuide('derivative')).route) {
    const { notebook, passage } = reading;
    const runtime = createNotebookMathRuntime(notebook.id);
    try {
      runtime.update(notebook.mathematics!);
      const curve = notebook.mathematics!.resources.find(r => r.kind === 'quadratic')!;
      const actual = compileExpression(runtime.expression(curve.id));
      const estimate = compileExpression(runtime.expression(passage.at.resource));
      if (passage.id === 'square-remainder') {
        for (const x of [-0.5, 0, 0.25, 0.5]) assert.equal(actual({ x }), x*x);
        continue;
      }
      const count = passage.id === 'affine-cost' ? 0 : passage.id === 'cloth-budget' ? 2 : 1;
      assert.equal(runtime.tangentSample(passage.at.resource).slope, count === 2 ? 4 : 2);
      for (const h of [-0.5, -0.25, 0, 0.1, 0.2, 0.25, 0.5, 1]) {
        const point = { x: 1 + h };
        const gap = actual(point) - estimate(point);
        assert.ok(Math.abs(gap - count*h*h) < 1e-12);
        if (count === 2) assert.equal(gap <= 0.02 + 1e-12, Math.abs(h) <= 0.1);
      }
    } finally { runtime.dispose(); }
  }
});

test('the reference is x, so its signed integral needs the factor two', async () => {
  const { model, a, b, progress } = readAccumulationUrl(new URL(accumulation, 'http://localhost').searchParams);
  assert.equal(model.id, 'linear');
  const frame = sampleAccumulation(model, a, b, progress);
  assert.equal(exactText(frame.signed), '5/8');
  assert.equal(2 * frame.total, 1.5**2 - 1);
  const symmetric = sampleAccumulation(model, -100, 100, 1);
  assert.equal(symmetric.total, 0);
  assert.equal(symmetric.area, 1);
  const side = (await loadGuide('derivative')).route[1]!.detour!;
  const runtime = createNotebookMathRuntime(side.notebook.id);
  try {
    runtime.update(side.notebook.mathematics!);
    const rate = compileExpression(runtime.expression(side.passage.at.resource));
    for (const x of [-1, 0, 1, 1.5]) assert.equal(rate({ x }), 2 * x);
  } finally { runtime.dispose(); }
});
