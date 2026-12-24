import { compileExpression, constant } from "../../../math/expression.ts";
import { createKpScalarExpression, createKpScalarParameter, createKpTypedMatrix } from "../../../math/typed-semantic-math.ts";
import { matrixProduct, MatrixProductGap, type MatrixProductCell } from "../../../math/matrix-product.ts";

const scalar = (id: string, n: number) => createKpScalarExpression({ id, expression:constant(n) });
export const edit = createKpScalarParameter({id:"A.2.3",name:"a23"});
export const weight = createKpScalarParameter({id:"B.3.2",name:"b32"});
export const product = matrixProduct({
  id:"example.AB",
  left: createKpTypedMatrix({id:"A",rows:[
    [scalar("A.1.1",1), scalar("A.1.2",0), scalar("A.1.3",2)],
    [scalar("A.2.1",-1), scalar("A.2.2",3), edit]
  ]}),
  right: createKpTypedMatrix({id:"B",rows:[
    [scalar("B.1.1",1), scalar("B.1.2",2), scalar("B.1.3",0)],
    [scalar("B.2.1",0), scalar("B.2.2",1), scalar("B.2.3",2)],
    [scalar("B.3.1",4), weight, scalar("B.3.3",-1)]
  ]})
});

const sources = [product.left, product.right, product.result].flatMap(m => m.rows.flat());
const terms = product.cells.flatMap(cell => cell.dot.pairs.map(pair => pair.product));
const compiled = [...sources,...terms].map(node => ({node, read:compileExpression(node.expression)}));

function inspect(a23:number,b32:0|1) {
  const values = new Map(compiled.map(({node,read}) => [node,read({a23,b32})]));
  return (node: typeof sources[number]) => {
    const value = values.get(node);
    if (value === undefined) throw new MatrixProductGap("Select an entry from this matrix product.");
    return value;
  };
}

export function impact(progress:number, b32:0|1) {
  if (!Number.isFinite(progress) || progress < 0 || progress > 1 || (b32 !== 0 && b32 !== 1))
    throw new MatrixProductGap("Use the given weight and a playhead between zero and one.");
  // The reference keeps B fixed even when the reader changes its weight.
  // Use tenths so all three factors and every intermediate sum fit exactly.
  const before = inspect(1,b32), value = inspect(1+Math.round(progress*20)/10,b32);
  const change = (cell: MatrixProductCell) => {
    const term = cell.dot.pairs.find(pair => pair.left === edit);
    const start = before(cell.result), end = value(cell.result);
    const role = !term ? "outside" : value(term.right) === 0 ? "zero" : "responsive";
    return { term, role, start, end, delta: end-start };
  };
  return { value, before, change };
}
