import { add, constant, negate, power } from '../expression.ts';
import { createKpScalarExpression, createKpScalarParameter, createKpTypedVector, defineKpTypedFunction } from '../typed-semantic-math.ts';
import { adaptKpTypedVectorFunctionToDifferentiableMap } from '../algebra/expression-differentiable-map.ts';
import { projectKpDerivativeAtToJacobian } from '../algebra/jacobian-projection.ts';
import { applyKpMatrixRepresentation } from '../algebra/matrix-representation.ts';
import { plane, PlaneGap, point, standard, type Point } from './plane-map.ts';

export type SensorRule = 'affine' | 'quadratic';
function sensorRule(kind: SensorRule) {
  const id = 'sensors.' + kind;
  const x = createKpScalarParameter({ id: id + '.x', name: 'x' });
  const y = createKpScalarParameter({ id: id + '.y', name: 'y' });
  const sum = add(x.expression, y.expression), difference = add(x.expression, negate(y.expression));
  const source = defineKpTypedFunction({ id, name: kind === 'affine' ? 'G' : 'F', parameters: [x,y] as const,
    output: createKpTypedVector({ id: id + '.output', entries: [
      createKpScalarExpression({ id: id + '.first', expression: kind === 'affine' ? add(constant(3),sum) : sum }),
      createKpScalarExpression({ id: id + '.second', expression: kind === 'affine'
        ? add(constant(1),difference) : add(sum,power(difference,2)) })
    ] as const }) });
  return adaptKpTypedVectorFunctionToDifferentiableMap({ id: id + '.map', source, domain: plane, codomain: plane });
}
const models = { affine: sensorRule('affine'), quadratic: sensorRule('quadratic') };
type Basis = typeof standard;

export function localReading(kind: SensorRule, origin: Point, displacement: Point,
  bases: { input?: Basis; output?: Basis }) {
  const source = models[kind];
  if (kind !== 'affine' && kind !== 'quadratic') throw new PlaneGap('unsupported-point', 'Choose a defined sensor rule.');
  for (const vector of [origin, displacement]) {
    if (!Array.isArray(vector) || vector.length !== 2 || ![vector[0],vector[1]].every(n => Number.isFinite(n) && Math.abs(n) <= 10))
      throw new PlaneGap('unsupported-point', 'Use two finite coordinates between −10 and 10 for the point and the step.');
  }
  const at = point(...origin), step = point(...displacement);
  const id = JSON.stringify([source.id, at, bases.input?.id, bases.output?.id]);
  const projected = projectKpDerivativeAtToJacobian({ id, source, at,
    domainBasis: bases.input, codomainBasis: bases.output });
  if (projected.status === 'repair-required') return projected;
  const representation = projected.representation;
  // The derivative acts on the displacement. Translation enters only in
  // the value at the base point, including for an affine sensor reading.
  const start = source.evaluate(at);
  const linearChange = projected.derivative.apply(step);
  const represented = applyKpMatrixRepresentation(representation, step);
  if (!plane.vectors.equality.equals(represented, linearChange))
    throw new PlaneGap('arithmetic', 'Check the derivative against the chosen input and output bases.');
  const actual = source.evaluate(plane.vectors.add(at, step));
  const estimate = plane.vectors.add(start, linearChange);
  const error = point(actual[0]! - estimate[0]!, actual[1]! - estimate[1]!);
  const [first, second] = representation.rows;
  const determinant = first![0]! * second![1]! - first![1]! * second![0]!;
  if (!Number.isFinite(determinant)) throw new PlaneGap('arithmetic', 'Check the supplied bases.');
  // A small nonzero corner can round away when subtracting two readings.
  // Keep the independent expansion separate from the measured residual.
  const difference = step[0] - step[1];
  const remainder = kind === 'affine' ? 0 : difference ** 2;
  if (kind === 'quadratic' && difference !== 0 && (!remainder || Math.abs(error[1] - remainder) > 1e-6 * remainder))
    throw new PlaneGap('arithmetic', 'Use a larger displacement to resolve the second-order change.');
  return { status: 'projected' as const, source: source.id, at, step, start, linearChange, actual, estimate, error,
    matrix: representation.rows, determinant: determinant || 0, remainder,
    bases: { input: representation.domainBasis.id, output: representation.codomainBasis.id },
    compact: projected.compact };
}
