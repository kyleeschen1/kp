import { createMatrixVectorRuntime, editMatrixVectorDocument, type Vector2 } from '../math-resources/public-api.ts';
import { createNotebookMathRuntime } from '../notebook/math-runtime.ts';
import { compileExpression } from '../math/expression.ts';
import { JourneyGap } from './journey-address.ts';
import { publishJourney } from './journey-transfer.ts';
import { keepAttempt, practiceReading, revisit, type Encounter, type Attempt } from './journey-attempts.ts';
import { initialLook, reflect, type ColumnFocus, type Support } from './journey-return.ts';

export function practice(raw: unknown, passage: string, encounter: Encounter) {
  const edition = publishJourney(raw);
  const reading = practiceReading(edition, passage);
  let response = initialLook(reading), helped: number | undefined, saved: Attempt | undefined;
  // The contrast prompt contains no salience, hints or previous answers.
  // A request for support is always legal, including before any attempt.
  const prompt = encounter === 'prediction'
    ? { question: reading.question, cue: reading.passage.at.member }
    : { question: reading.question };
  return {
    prompt,
    point(member: ColumnFocus) {
      response = reflect(reading, response, { type: 'point', member });
    },
    write(field: 'prediction' | 'uncertainty' | 'revisionQuestion', value: string) {
      if (saved) throw new JourneyGap('invalid-attempt', 'Refine the question on the saved attempt.');
      response = reflect(reading, response, { type: 'write', field, value });
    },
    help(kind: Support) {
      if (saved) throw new JourneyGap('invalid-attempt', 'Reopen the reasoning from the saved attempt.');
      if (kind === 'algebra' && reading.detour?.passage.at.view !== 'equation') throw new JourneyGap('missing-passage', 'Open the reasoning for this question.');
      response = reflect(reading, response, { type: 'help', kind });
      return kind === 'hint' ? reading.passage.hint : kind === 'reasoning' ? reading.answer : reading.detour!.answer;
    },
    keep() {
      helped ??= response.assistance.length;
      response = reflect(reading, response, { type: 'keep' });
    },
    finish() {
      if (helped === undefined) throw new JourneyGap('invalid-attempt', 'Keep your first thought or question before saving.');
      return saved ??= keepAttempt({ edition, passage, encounter, response, helpBeforeKeep: helped });
    }
  };
}

export type Check =
  | { kind: 'other-input'; input: Vector2 }
  | { kind: 'tangent-error'; step: number; error: number; unit: 'm²' | 'cm²' }
  | { kind: 'explanation' };

// Feedback compares evidence with a prediction. Open explanations are
// intentionally left for reflection. No language or ability score is inferred.
export function compareAnswer(saved: Attempt, check: Check) {
  const { reading } = revisit(saved);
  const { notebook, evidence } = reading;
  if (check.kind === 'explanation') return { kind: 'reflect', reasoning: reading.answer } as const;
  if (check.kind === 'other-input' && evidence.type === 'matrixObject') {
    const source = notebook.matrixResources!.find(d => d.id === evidence.resource)!;
    const [x, y] = check.input;
    const invalid = (n: number) => !Number.isFinite(n) || Math.abs(n) > 10 || Math.round(n * 1e6) / 1e6 !== n;
    if (check.input.length !== 2 || invalid(x) || invalid(y) || source.matrix.entries.some(row => row.some(n => !Number.isInteger(n)))
      || source.vector.entries.some(invalid))
      throw new JourneyGap('invalid-attempt', 'Check integer matrices with inputs in [−10, 10] to six decimal places, or compare the reasoning.');
    const runtime = createMatrixVectorRuntime(source);
    try {
      const { input, result } = runtime.sample();
      if (x === input[0] && y === input[1]) return { kind: 'same-input', input, result } as const;
      const edit = editMatrixVectorDocument(source, { kind: 'vector', field: 'x', text: String(x) });
      runtime.update(editMatrixVectorDocument(edit, { kind: 'vector', field: 'y', text: String(y) }));
      const other = runtime.sample().result;
      const same = other.every((n, i) => Math.round(n*1e6) === Math.round(result[i]!*1e6));
      return { kind: same ? 'collision' as const : 'different-output' as const, result, other };
    } finally { runtime.dispose(); }
  }
  if (check.kind === 'tangent-error' && evidence.type === 'mathObject') {
    const target = notebook.mathematics!.resources.find(r => r.id === evidence.resource);
    if (target?.kind !== 'tangent' || !Number.isFinite(check.step) || Math.abs(check.step) > 10 || !Number.isFinite(check.error)
      || !['m²', 'cm²'].includes(check.unit))
      throw new JourneyGap('invalid-attempt', 'Supply a finite area estimate, its unit and a step in [−10, 10] for a tangent.');
    const runtime = createNotebookMathRuntime(notebook.id);
    try {
      runtime.update(notebook.mathematics!);
      const point = { x: target.at + check.step };
      const actual = compileExpression(runtime.expression(target.source))(point);
      const estimate = compileExpression(runtime.expression(target.id))(point);
      // Subtraction can round a tiny corner to zero. For a quadratic the
      // exact remainder a·h² gives a stable comparison even at that scale.
      const curve = runtime.resource(target.source);
      if (curve.kind !== 'quadratic') throw new JourneyGap('missing-source', 'Restore the original quadratic.');
      const gap = curve.coefficients.a * check.step ** 2;
      const submitted = check.error / (check.unit === 'm²' ? 1 : 10000);
      if (check.step && curve.coefficients.a && gap === 0 || check.error && submitted === 0)
        throw new JourneyGap('invalid-attempt', 'Use a step and an area large enough to represent.');
      return { kind: Math.abs(submitted - gap) <= 1e-12 * Math.abs(gap) ? 'agrees' as const : 'compare-gap' as const, point, actual, estimate, gap };
    } finally { runtime.dispose(); }
  }
  throw new JourneyGap('unsupported-member', 'Choose a comparison belonging to the original mathematical example.');
}
