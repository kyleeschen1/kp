import test from 'node:test';
import assert from 'node:assert/strict';
import { authorJourney } from '../scripts/author-journey.ts';
import guide from '../content/authoring/journeys/arch.ts';
import { resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { readPinned } from '../src/fraction-notebook/journey-transfer.ts';
import { prepareMathNotebook } from '../src/fraction-notebook/math-document.ts';
import { prepareQuadraticForms } from '../src/math/authoring/quadratic-forms.ts';
import { compileExpression } from '../src/math/expression.ts';
import { createNotebookMathRuntime } from '../src/notebook/math-runtime.ts';

test('can the same strip hang at 3 metres? Match its endpoints and rule out every higher position', async () => {
  const reopened = readPinned(JSON.parse(await authorJourney(['arch','--export'])));
  assert.deepEqual(reopened.journey, guide);
  const { route } = resolveJourney(reopened.journey);
  assert.equal(route.length, 2);
  for (const [i,r] of route.entries()) {
    // A plain reading has no graph. It must give a solvable problem before revealing the width.
    assert.ok(r.question.includes(i === 0 ? '−x² + 2x + 3' : '−x² + 3'));
    const part = JSON.parse(await authorJourney(['arch','--notebook', r.passage.id]));
    const { notebook } = prepareMathNotebook('quadratic', part);
    assert.deepEqual(notebook, r.notebook);
    const runtime = createNotebookMathRuntime(notebook.id);
    try {
      runtime.update(notebook.mathematics!);
      const resource = runtime.resource(r.evidence.resource);
      assert.equal(resource.kind, 'quadratic');
      const f = compileExpression(runtime.expression(resource.id));
      const { expanded, factored, vertex } = prepareQuadraticForms(resource.coefficients);
      assert.equal(vertex.kind, 'available');
      assert.equal(factored.kind, 'available');
      const centre = 1-i, height = 3-i;
      assert.deepEqual(vertex.parameters, { a: -1, h: centre, k: height+1 });
      assert.equal(f({ x: 0 }), 3);
      assert.equal(f({ x: centre - 1 }), height);
      assert.equal(f({ x: centre + 1 }), height);
      if (i === 0) assert.deepEqual(factored.parameters.roots, [-1,3]);
      for (const x of factored.parameters.roots) assert.ok(Math.abs(f({ x })) < 1e-12);
      for (const form of [expanded, vertex, factored]) {
        const evaluate = compileExpression(form.expression);
        for (let x = -4; x <= 4; x += 0.125) assert.ok(Math.abs(evaluate({ x }) - f({ x })) < 1e-12);
      }
      // Shifting the centre by t moves the farther end to distance
      // 1 + |t| from the vertex. That end determines the limiting height.
      for (let t = -2; t <= 2; t += 0.125) {
        const limit = Math.min(f({ x: centre + t - 1 }), f({ x: centre + t + 1 }));
        assert.equal(limit, height+1-(1+Math.abs(t))**2);
        assert.ok(limit <= height);
      }
    } finally { runtime.dispose(); }
  }
});
