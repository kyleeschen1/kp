import test from 'node:test';
import assert from 'node:assert/strict';
import { encounter } from '../content/authoring/journeys/practice/encounters.ts';
import inverse from '../content/authoring/journeys/inverse.ts';
import derivative from '../content/authoring/journeys/derivative.ts';
import { compareAnswer, practice } from '../src/fraction-notebook/journey-practice.ts';
import { readAttempts, revisit } from '../src/fraction-notebook/journey-attempts.ts';
import { reviewRevisions } from '../src/fraction-notebook/journey-revision.ts';
import { editMatrixVectorDocument } from '../src/math-resources/data-api.ts';
import { proseText } from '../src/fraction-notebook/model.ts';
import { publishJourney } from '../src/fraction-notebook/journey-transfer.ts';

test('the second question withdraws the cue and the first thought survives a more precise question', () => {
  const session = encounter('recovery', 'prediction');
  assert.equal(session.prompt.cue, 'column.1');
  session.point('column.0');
  session.write('uncertainty', 'Why does x disappear?');
  session.write('prediction', 'The product has lost information.');
  session.keep();
  assert.match(session.help('algebra'), /2p/);
  session.write('prediction', 'Replace this answer');
  session.point('result');
  session.write('revisionQuestion', 'I can eliminate y. How would I know to try that?');
  session.keep();
  const kept = session.finish();
  const { attempt, reading, requestedBefore, requestedAfter } = revisit(JSON.parse(JSON.stringify(kept)));
  assert.equal(attempt.response.target.member, 'column.0');
  assert.equal(attempt.response.prediction, 'The product has lost information.');
  assert.equal(attempt.response.uncertainty, 'Why does x disappear?');
  assert.match(attempt.response.revisionQuestion, /know to try/);
  assert.deepEqual(requestedBefore, []);
  assert.deepEqual(requestedAfter, ['algebra']);
  assert.equal(session.finish().id, kept.id);
  assert.deepEqual(compareAnswer(kept, { kind: 'explanation' }), { kind: 'reflect', reasoning: reading.answer });
  assert.ok(!JSON.stringify(publishJourney(inverse)).includes('know to try'));
  for (const topic of ['recovery', 'approximation'] as const) {
    const next = encounter(topic, 'contrast');
    assert.deepEqual(Object.keys(next.prompt), ['question']);
    assert.notEqual(next.prompt.question, encounter(topic, 'prediction').prompt.question);
    const hint = next.help('hint');
    assert.ok(hint.length);
    next.keep();
    assert.ok(next.help('reasoning').length);
    const { requestedBefore, requestedAfter } = revisit(next.finish());
    assert.deepEqual(requestedBefore, ['hint']);
    assert.deepEqual(requestedAfter, ['reasoning']);
  }
});

test('many alternative inputs work. The original input and a genuine miss give different evidence', () => {
  const next = encounter('recovery', 'contrast');
  assert.throws(() => next.finish(), { code: 'invalid-attempt' });
  next.write('prediction', 'Try moving in the opposite direction.');
  next.keep();
  const saved = next.finish();
  for (let t = -4; t <= 5; t += 0.25) {
    const answer = compareAnswer(saved, { kind: 'other-input', input: [1-2*t, t] });
    assert.equal(answer.kind, t ? 'collision' : 'same-input');
  }
  assert.equal(compareAnswer(saved, { kind: 'other-input', input: [0.8, 0.1] }).kind, 'collision');
  assert.equal(compareAnswer(saved, { kind: 'other-input', input: [0.8, 0.100001] }).kind, 'different-output');
  for (const y of [1e-10, 101, Infinity, NaN])
    assert.throws(() => compareAnswer(saved, { kind: 'other-input', input: [1, y] }), { code: 'invalid-attempt' });
});

test('a learner can work in either area unit, halve the step, or explain the discrepancy in words', () => {
  for (const mode of ['prediction', 'contrast'] as const) {
    const session = encounter('approximation', mode);
    session.write('uncertainty', 'Do the units change when I square?');
    session.keep();
    const attempt = session.finish(), sails = mode === 'prediction' ? 1 : 2;
    for (const step of [0, 0.5, -0.25, 0.1, 1e-8]) {
      const error = sails * step * step;
      for (const unit of ['m²', 'cm²'] as const) {
        const evidence = compareAnswer(attempt, { kind: 'tangent-error', step, unit, error: unit === 'cm²' ? 10000 * error : error });
        assert.equal(evidence.kind, 'agrees');
        assert.ok(Math.abs(evidence.actual - evidence.estimate - error) < 1e-12);
      }
    }
    assert.equal(compareAnswer(attempt, { kind: 'tangent-error', step: 1e-8, error: 0, unit: 'm²' }).kind, 'compare-gap');
    assert.throws(() => compareAnswer(attempt, { kind: 'other-input', input: [1, 0] }), { code: 'unsupported-member' });
    assert.ok(!JSON.stringify(publishJourney(derivative)).includes('Do the units'));
  }
});

test('a revised source starts fresh. Historical help and a different calculation remain tied to the earlier evidence', () => {
  const earlier = encounter('recovery', 'contrast');
  earlier.help('reasoning');
  earlier.write('prediction', 'It could also be minus one and one.');
  earlier.keep();
  const saved = earlier.finish();
  const index = reviewRevisions(inverse);
  const before = index.reading('new-map')!, d = before.notebook;
  const edited = { ...d, revision: d.revision + 1,
    cells: d.cells.map(c => c.id === before.passage.question
      ? { ...c, content: [proseText('Can (x + 2y, 2x + 3y) give (1, 2) for a different input?')] }
      : c.id === before.passage.answer ? { ...c, content: [proseText('Twice the first minus the second fixes y = 0, hence x = 1.')] } : c),
    matrixResources: [editMatrixVectorDocument(d.matrixResources![0]!, { kind: 'matrix', field: 'a11', text: '3' })] };
  const report = index.compare(edited);
  const changed = index.reviewed(report, report.review);
  const next = practice(changed, 'new-map', 'contrast');
  next.keep();
  const newer = next.finish();
  assert.notEqual(newer.questionKey, saved.questionKey);
  const history = readAttempts(JSON.parse(JSON.stringify([saved, newer])));
  const input = [-1, 1] as const;
  assert.equal(compareAnswer(history[0]!, { kind: 'other-input', input }).kind, 'collision');
  assert.equal(compareAnswer(history[1]!, { kind: 'other-input', input }).kind, 'different-output');
  assert.equal(revisit(history[0]).reading.passage.at.digest, before.passage.at.digest);
  assert.equal(revisit(history[1]).attempt.response.prediction, '');
  assert.match(revisit(history[1]).reading.question, /3y/);
  assert.match(revisit(history[0]).reading.question, /4y/);
  assert.throws(() => readAttempts([saved, saved]), { code: 'source-conflict' });
  for (const edit of [{ passage: 'stretch' }, { edition: newer.edition }, { helpBeforeKeep: 2 },
    { response: { ...saved.response, kept: false } }, { score: 1 }, { questionKey: newer.questionKey }])
    assert.throws(() => revisit({ ...saved, ...edit }));
});
