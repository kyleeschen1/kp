import test from 'node:test';
import assert from 'node:assert/strict';
import { authorJourney, loadGuide } from '../scripts/author-journey.ts';
import sensors from '../content/authoring/journeys/sensors.ts';
import inverse from '../content/authoring/journeys/inverse.ts';
import { resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { readPinned } from '../src/fraction-notebook/journey-transfer.ts';
import { prepareMathNotebook } from '../src/fraction-notebook/math-document.ts';
import { createMatrixVectorRuntime, editMatrixVectorDocument } from '../src/math-resources/public-api.ts';
import { planeMap } from '../src/math/authoring/plane-map.ts';

const readings = resolveJourney(sensors).route;
const doc = (id: string) => readings.find(r => r.passage.id === id)!.notebook.matrixResources![0]!;

test('the same collision argument travels with fresh operands and the original columns reappear', async () => {
  const { route } = await loadGuide('sensors');
  const first = resolveJourney(inverse).route;
  const original = first.find(r => r.passage.id === 'invisible-change')!;
  const reused = route.find(r => r.passage.id === 'unheard-change')!;
  for (const key of ['question', 'answer'] as const) assert.equal(original[key], reused[key]);
  assert.equal(original.passage.hint, reused.passage.hint);
  assert.deepEqual(original.passage.needs, reused.passage.needs);
  assert.notEqual(original.passage.at.resource, reused.passage.at.resource);
  assert.notDeepEqual(original.notebook.matrixResources![0]!.matrix.entries, doc('unheard-change').matrix.entries);
  assert.deepEqual(first.find(r => r.passage.id === 'cancellation')!.notebook.matrixResources![0]!.matrix.entries,
    doc('silent-channel').matrix.entries);
  assert.deepEqual(readPinned(JSON.parse(await authorJourney(['sensors','--export']))).journey, sensors);
  for (const [i, reading] of route.entries()) {
    const data = JSON.parse(await authorJourney(['sensors','--notebook',reading.passage.id]));
    const { notebook } = prepareMathNotebook('matrix', data);
    const runtime = createMatrixVectorRuntime(notebook.matrixResources![0]!);
    try { assert.deepEqual(runtime.sample().result, [[3,3],[3,3],[3,1],[3,3.01],[0,5]][i]); }
    finally { runtime.dispose(); }
  }
});

test('the readings conceal exactly the changes (t, −t). The second measurement removes that ambiguity', () => {
  const hidden = planeMap('sum', doc('two-sensors').matrix.entries);
  const distinct = planeMap('difference', doc('difference-sensor').matrix.entries);
  assert.deepEqual(hidden.rows, doc('unheard-change').matrix.entries);
  for (let x = -5; x <= 5; x += 0.5) for (let y = -5; y <= 5; y += 0.5) {
    assert.equal(hidden.map.apply([x,y]).every(n => n === 0), x === -y);
    assert.equal(distinct.map.apply([x,y]).every(n => n === 0), x === 0 && y === 0);
  }
  const remixes = ['two-sensors', 'unheard-change'].map(id => {
    const runtime = createMatrixVectorRuntime(doc(id));
    try {
      const { input: [voice,guitar], result } = runtime.sample();
      assert.deepEqual(result, [3,3]);
      return voice + guitar/2;
    } finally { runtime.dispose(); }
  });
  assert.deepEqual(remixes, [2.5,2]);
  assert.equal(hidden.recover([3,3]).kind, 'line');
  assert.equal(hidden.recover([3,4]).kind, 'unreachable');
  assert.deepEqual(distinct.recover([3,1]), { kind: 'unique', input: [2,1] });
});

test('an invertible mixer can amplify a one-hundredth error into a whole unit', () => {
  const d = doc('nearly-identical');
  const runtime = createMatrixVectorRuntime(d);
  try {
    const start = runtime.sample();
    const moved = editMatrixVectorDocument(d, { kind: 'vector', field: 'x', text: '1' });
    runtime.update(editMatrixVectorDocument(moved, { kind: 'vector', field: 'y', text: '2' }));
    const finish = runtime.sample();
    assert.deepEqual(finish.result, [3,3.02]);
    // Check the measurement in hundredths independently of floating point subtraction.
    for (const sample of [start, finish]) {
      const [x,y] = sample.input;
      const difference = Math.round(sample.result[1]*100) - Math.round(sample.result[0]*100);
      assert.equal(difference, y);
      assert.equal(sample.result[0]-difference, x);
    }
    assert.equal(finish.input[1]-start.input[1], 1);
    assert.equal(Math.round((finish.result[1]-start.result[1])*100), 1);
  } finally { runtime.dispose(); }
});
