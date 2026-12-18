import { planeMap, skew, type PlaneRows, type Point } from '../../../../src/math/authoring/plane-map.ts';
import { applyKpMatrixRepresentation } from '../../../../src/math/algebra/matrix-representation.ts';
import { matrix, product } from '../../../../src/math/authoring/matrices.ts';
import { compareInputs } from '../../../../src/math/matrix-input-comparison.ts';

function example(id: string, rows: PlaneRows, point: Point) {
  const model = planeMap(id, rows);
  const output = model.map.apply(point);
  const target: Point = [output[0]!, output[1]!];
  const representation = model.represent(skew, skew);
  const represented = applyKpMatrixRepresentation(representation, point);
  if (!model.map.codomain.vectors.equality.equals(output, represented))
    throw new Error('The change of coordinates changed the represented output.');
  let collision;
  if (model.direction) {
    const other: Point = [point[0] + model.direction[0], point[1] + model.direction[1]];
    const pair = matrix(id + '.inputs', [[point[0], other[0]], [point[1], other[1]]]);
    const proof = compareInputs(product({ id: id + '.check', left: matrix(id, model.rows), right: pair }));
    if (proof.kind !== 'lost-difference') throw new Error('Proposed collision was not reproduced.');
    collision = { other, proof: proof.kind, difference: model.direction };
  }
  return { id, rows, point, output, determinant: model.determinant, rank: model.rank, recovery: model.recover(target),
    collision, inSkewBasis: { columns: skew.vectors, rows: representation.rows, input: skew.coordinates(point),
      output: skew.coordinates(output), backInStandardCoordinates: represented } };
}

export default {
  question: 'Could a different input give this same reading?',
  assumptions: 'A real plane map with integer entries from −10 to 10. Both coordinate descriptions refer to the same physical vector.',
  examples: [example('cancellation', [[2,-1],[1,2]], [1,2]), example('sum', [[1,1],[1,1]], [1,2]),
    example('zero', [[0,0],[0,0]], [1,2])],
  limitation: 'Numeric evidence only. Animated changes of basis require a separate supported view.'
};
