import { createKpCartesianSpace, type KpCoordinates } from '../algebra/standard-spaces.ts';
import { createKpFiniteBasis } from '../algebra/finite-basis.ts';
import { createKpLinearMap } from '../algebra/linear-map.ts';
import { representKpLinearMap } from '../algebra/matrix-representation.ts';

export type Point = readonly [number, number];
export type PlaneRows = readonly [Point, Point];
type Coordinates = KpCoordinates<2>;
export const plane = createKpCartesianSpace({ id: 'journeys.real-plane', label: 'Real plane', dimension: 2 });
const evidence = { kind: 'tested', suiteId: 'tests/fraction-notebook-journey-linear.test.ts',
  equalityId: plane.vectors.equality.id } as const;

export class PlaneGap extends Error {
  readonly status = 'repair-required';
  readonly code: 'unsupported-matrix' | 'unsupported-point' | 'dependent-basis' | 'arithmetic';
  constructor(code: PlaneGap['code'], message: string) {
    super(message); this.name = 'PlaneGap'; this.code = code;
  }
}
export function point(x: number, y: number): Point {
  if (![x,y].every(Number.isFinite)) throw new PlaneGap('arithmetic', 'Use finite coordinates.');
  return Object.freeze([x || 0, y || 0] as const);
}
function readPoint(raw: unknown, limit: number, code: 'unsupported-matrix' | 'unsupported-point'): Point {
  if (!Array.isArray(raw) || raw.length !== 2 || [0,1].some(i => !Number.isInteger(raw[i]) || Math.abs(raw[i]) > limit))
    throw new PlaneGap(code, 'Choose two integer coordinates between −' + limit + ' and ' + limit + '.');
  return point(raw[0], raw[1]);
}

// Limit the coefficients before any rank decision. These integer products
// and cross products are exact in JS, even when the inverse is fractional.
export function planeRows(raw: unknown): PlaneRows {
  if (!Array.isArray(raw) || raw.length !== 2) throw new PlaneGap('unsupported-matrix', 'Use two rows of two integers.');
  return Object.freeze([readPoint(raw[0], 10, 'unsupported-matrix'), readPoint(raw[1], 10, 'unsupported-matrix')] as const);
}
const det = ([[a,b],[c,d]]: PlaneRows) => (a*d-b*c) || 0;
function multiply([[a,b],[c,d]]: PlaneRows, value: Coordinates): Point {
  if (value.length !== 2) throw new PlaneGap('unsupported-point', 'Use two coordinates.');
  return point(a*value[0]! + b*value[1]!, c*value[0]! + d*value[1]!);
}
function solveUnique(rows: PlaneRows, value: Coordinates) {
  const [[a,b],[c,d]] = rows, determinant = det(rows);
  if (!determinant) throw new PlaneGap('dependent-basis', 'Choose two independent vectors for a unique coordinate description.');
  return point((d*value[0]! - b*value[1]!)/determinant, (a*value[1]! - c*value[0]!)/determinant);
}

export function planeBasis(id: string, columns: PlaneRows) {
  const vectors = planeRows(columns), [[a,c],[b,d]] = vectors;
  const rows: PlaneRows = [[a,b],[c,d]];
  if (!det(rows)) throw new PlaneGap('dependent-basis', 'Choose two independent basis directions.');
  return createKpFiniteBasis({ id, space: plane, vectors,
    coordinates: v => solveUnique(rows, v), fromCoordinates: v => multiply(rows, v), coordinateIsomorphism: evidence });
}
export const standard = planeBasis('journeys.standard', [[1,0],[0,1]]);
export const skew = planeBasis('journeys.skew', [[1,1],[0,1]]);

type Preimage =
  | { readonly kind: 'unreachable' }
  | { readonly kind: 'unique'; readonly input: Point }
  | { readonly kind: 'line'; readonly input: Point; readonly direction: Point }
  | { readonly kind: 'plane' };

export function planeMap(id: string, source: PlaneRows) {
  const rows = planeRows(source), [[a,b],[c,d]] = rows, determinant = det(rows);
  const map = createKpLinearMap({ id, domain: plane, codomain: plane, apply: v => multiply(rows, v), linearity: evidence });
  const rank = determinant ? 2 : (a || b || c || d) ? 1 : 0;
  const direction = rank === 2 ? undefined : rank === 0 ? point(1,0) : (a || b) ? point(-b,a) : point(-d,c);
  function recover(target: Point): Preimage {
    const output = readPoint(target, 100000, 'unsupported-point'), [p,q] = output;
    if (rank === 2) return { kind: 'unique', input: solveUnique(rows, output) };
    if (rank === 0) return p || q ? { kind: 'unreachable' } : { kind: 'plane' };
    // Reachability requires membership in the column line. Either column
    // may vanish, so test both before solving the first nonzero row.
    if (a*q !== c*p || b*q !== d*p) return { kind: 'unreachable' };
    const input = a ? point(p/a, 0) : b ? point(0, p/b) : c ? point(q/c, 0) : point(0, q/d);
    return { kind: 'line', input, direction: direction! };
  }
  function represent(domain = standard, codomain = standard) {
    return representKpLinearMap({ id: id + '.' + domain.id + '.' + codomain.id, map, domainBasis: domain, codomainBasis: codomain });
  }
  return { map, rows, rank, determinant, direction, recover, represent };
}
