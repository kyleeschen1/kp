import { compileExpression } from '../expression.ts';
import { prepareQuadraticForms } from './quadratic-forms.ts';
import { coefficientLimit } from './quadratic-contract.ts';
import { PlaneGap, planeMap, point, type Point, type PlaneRows } from './plane-map.ts';

const arithmeticGap = () => new PlaneGap('arithmetic', 'Check this example against the real quadratic and the two eigenvector equations.');
const norm = ([x,y]: Point) => Math.max(Math.abs(x), Math.abs(y));

function direction([[a,b],[c,d]]: PlaneRows, value: number) {
  // A nonzero row of A − λI determines a perpendicular direction. Use
  // the longer row so a vanishing first equation cannot erase a solution.
  const first = point(b,value-a), second = point(value-d,c);
  const vector = norm(first) >= norm(second) ? first : second;
  const scale = norm(vector) * Math.sign(vector[0] || vector[1]);
  if (scale === 0) throw arithmeticGap();
  return point(vector[0]/scale, vector[1]/scale);
}

export function realDirections(id: string, rows: PlaneRows) {
  const model = planeMap(id, rows);
  const [[a,b],[c,d]] = model.rows, trace = a+d;
  const constant = model.determinant, discriminant = trace*trace-4*constant;
  // A determinant can exceed the notebook coefficient range. Dividing
  // through by a power of two keeps the same roots without decimal error.
  let scale = 1;
  while (Math.max(Math.abs(trace), Math.abs(constant)) > scale * coefficientLimit) scale *= 2;
  const forms = prepareQuadraticForms({ a: 1/scale, b: -trace/scale, c: constant/scale });
  const polynomial = { leading: 1, linear: -trace || 0, constant, discriminant };
  const base = { id, rows: model.rows, polynomial, field: 'real' as const };
  const roots = forms.factored;
  if (roots.kind === 'unavailable') {
    if (roots.reason !== 'no-real-factors' || discriminant >= 0) throw arithmeticGap();
    return { ...base, kind: 'no-real-directions' as const, pairs: [] as const, diagonalizable: false as const };
  }
  if (roots.parameters.multiplicity === 'linear' || discriminant < 0 ||
    (roots.parameters.multiplicity === 'distinct') !== (discriminant > 0)) throw arithmeticGap();
  const [lo,hi] = roots.parameters.roots;
  const evaluate = compileExpression(forms.expanded.expression);
  function pair(value: number, vector = direction(model.rows, value)) {
    const image = model.map.apply(vector);
    const residual = point(image[0]! - value*vector[0], image[1]! - value*vector[1]);
    const polynomialResidual = scale * evaluate({ x: value });
    if (!Number.isFinite(polynomialResidual) || Math.abs(polynomialResidual) > 1e-10 ||
      norm(vector) === 0 || norm(residual) > 1e-10) throw arithmeticGap();
    return { value, vector, image, residual, polynomialResidual };
  }
  const scalar = !b && !c && a === d;
  if (!scalar && !discriminant)
    return { ...base, kind: 'defective' as const, pairs: [pair(lo)] as const, diagonalizable: false as const };
  const first = scalar ? pair(lo, [1,0]) : pair(lo);
  const second = scalar ? pair(hi, [0,1]) : pair(hi);
  const area = first.vector[0]*second.vector[1] - second.vector[0]*first.vector[1];
  if (Math.abs(area) <= 1e-10) throw arithmeticGap();
  return { ...base, kind: scalar ? 'scalar' as const : 'distinct' as const, pairs: [first, second] as const,
    diagonalizable: true as const, basisDeterminant: area };
}
