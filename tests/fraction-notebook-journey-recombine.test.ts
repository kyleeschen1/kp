import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import { authorJourney } from '../scripts/author-journey.ts';
import jacobian from '../content/authoring/journeys/jacobian.ts';
import { editMatrixVectorDocument } from '../src/math-resources/data-api.ts';
import { linearReading, resolveJourney } from '../src/fraction-notebook/journey-compose.ts';
import { exampleIndex } from '../src/fraction-notebook/journey-search.ts';
import { previewRoute, routeRequest } from '../src/fraction-notebook/journey-recombine.ts';
import { reviewRevisions } from '../src/fraction-notebook/journey-revision.ts';
import { readPinned } from '../src/fraction-notebook/journey-transfer.ts';

const file = 'content/authoring/journeys/requests/geometry-first.json';
const request = routeRequest(jacobian);
const original = resolveJourney(jacobian);

test('a synthetic assistant request changes the framing and order only, down to the optional return', async () => {
  const response: unknown = JSON.parse(await readFile(file, 'utf8'));
  const proposed = previewRoute(jacobian, response);
  const { journey, route } = proposed;
  const found = exampleIndex([jacobian]).find('jacobian/square-remainder');
  assert.equal(found.kind, 'example');
  assert.equal(found.example.continues, 'square-tangent');
  assert.equal(found.example.detour, 'signed-change');
  assert.equal(original.route[0]!.passage.id, 'two-sensors');
  assert.equal(route[0]!.passage.id, 'square-tangent');
  assert.deepEqual(found.example.at, route[1]!.passage.at);
  assert.equal(route[1]!.detour!.passage.id, 'signed-change');
  assert.notEqual(journey.guide.introduction, jacobian.guide.introduction);
  assert.deepEqual(journey.notebooks, jacobian.notebooks);
  assert.deepEqual(journey.guide.passages, jacobian.guide.passages);
  const cmd = ['jacobian', '--route'];
  assert.deepEqual(JSON.parse(await authorJourney(cmd)), request);
  assert.equal(await authorJourney([...cmd,file]), linearReading(journey));
  const reopened = readPinned(JSON.parse(await authorJourney([...cmd,file,'--export'])));
  assert.deepEqual(reopened.journey, journey);
  assert.deepEqual(JSON.parse(await authorJourney([...cmd,file,'--notebook','signed-change'])), route[1]!.detour!.notebook);
  assert.deepEqual(routeRequest(jacobian), request);
  assert.throws(() => previewRoute(journey, request), { code: 'stale-source' });
});

test('a complete but misleading order is rejected, including a gap in an inseparable argument', () => {
  const arrange = (...indices: number[]) => previewRoute(jacobian,
    { ...request, route: indices.map(i => request.route[i]) });
  assert.throws(() => arrange(0,1,4,2,3,5,6), /Explain quadratic-error before quiet-direction/);
  assert.throws(() => arrange(0,1,2,4,5,6), { code: 'missing-premise' });
  assert.throws(() => arrange(2,0,1,3,4,5,6), /square-remainder immediately after square-tangent/);
  assert.throws(() => arrange(0,2,3,1,4,5,6), /two-nudges immediately after two-sensors/);
  assert.throws(() => arrange(0,0,2,3,4,5,6), { code: 'invalid-guide' });
  assert.throws(() => arrange(0,1,2,3,4,5), { code: 'invalid-guide' });
  assert.throws(() => previewRoute(jacobian, { ...request, route: [...request.route,'signed-change'] }), { code: 'invalid-detour' });
  assert.throws(() => previewRoute(jacobian, { ...request, route: [...request.route,'made-up'] }), { code: 'missing-passage' });
  assert.throws(() => previewRoute(jacobian, { ...request, introduction: '\n' }), { code: 'invalid-prose' });
  assert.throws(() => previewRoute(jacobian, { ...request, notebooks: [] }), { code: 'invalid-guide' });
  assert.throws(() => previewRoute(jacobian, { ...request, guide: 'derivative' }), { code: 'stale-source' });
  assert.deepEqual(previewRoute(jacobian, request), original);
});

test('even one newly reviewed number or changed premise invalidates a prior order proposal', () => {
  const versions = reviewRevisions(jacobian);
  const doc = versions.reading('two-nudges')!.notebook;
  const edit = { ...doc, revision: doc.revision + 1, matrixResources: [
    editMatrixVectorDocument(doc.matrixResources![0]!, { kind: 'vector', field: 'y', text: '-0.25' })
  ] };
  const edited = { ...jacobian, notebooks: jacobian.notebooks.map(d => d.id === doc.id ? edit : d) };
  assert.throws(() => previewRoute(edited, request), { code: 'stale-source' });
  const report = versions.compare(edit);
  const next = versions.reviewed(report, report.review);
  assert.throws(() => previewRoute(next, request), { code: 'stale-source' });
  const changed = { ...jacobian, guide: { ...jacobian.guide, passages: jacobian.guide.passages.map(p =>
    p.id === 'signed-change' ? { ...p, assumptions: 'Use the signed rate.' } : p) } };
  assert.throws(() => previewRoute(changed, request), { code: 'stale-source' });
});
