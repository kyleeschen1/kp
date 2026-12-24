import { createKpScalarParameter,createKpTypedMatrixFromRows } from "../../../math/typed-semantic-math.ts";
import { dimensions,readNotation } from "../latex/notation.ts";
import { projectMath } from "../latex/projection.ts";
import { LayoutGap } from "../layout-values.ts";
import { exp,part,row,shelfUrl } from "./catalog.ts";
import type { Reference } from "./reference.ts";

const operation=(s:string)=>part("order",s);
const operations=[
  {id:"sum",name:"Add",source:"A+B",cells:[{math:row("A",operation("+"),"B")},"Both shapes equal","Shape of A"],
    claim:"Each entry needs a corresponding entry in the other matrix.",
    trap:["Equal numbers of entries are enough.","Two by three and three by two both have six entries but their positions disagree."],
    recall:{column:0,role:"order",prompt:"Which operation combines corresponding entries by addition?"}},
  {id:"product",name:"Multiply",source:"AB",cells:[{math:row("A",operation("B"))},"A has as many columns as B has rows","Rows of A × columns of B"],
    claim:"For column vectors the right factor acts first. The inner dimensions must agree.",
    trap:["If AB exists, so does BA.","Take A with shape 2 × 3 and B with shape 3 × 1. Only AB is defined."],
    recall:{column:0,role:"order",prompt:"Which matrix acts first in AB?"},link:["Trace the row and column",shelfUrl("matrix.product")]},
  {id:"opposite",name:"Reverse",source:"BA",cells:[{math:row("B",operation("A"))},"B has as many columns as A has rows","Rows of B × columns of A"],
    claim:"Reversing the order changes which indices meet.",
    trap:["If both products exist, the outputs have the same shape.","With 2 × 3 and 3 × 2 factors, AB is 2 × 2 and BA is 3 × 3."],
    recall:{column:0,role:"order",prompt:"Which factor acts before B in the reversed product?"}},
  {id:"gram",name:"Gram matrix",source:"A^T A",cells:[{math:row(exp("A",operation("T")),"A")},"Any real A","Columns of A × columns of A"],
    claim:"The entries are dot products of columns of A. The matrix is always symmetric.",
    trap:["AᵀA is always invertible.","Two equal columns give a nonzero vector whose image under A is zero."],
    recall:{column:0,role:"order",prompt:"Which operation turns the first copy’s columns into rows?"}},
  {id:"inverse",name:"Inverse",source:"A^{-1}",cells:[{math:exp("A",operation("-1"))},"Square and invertible","Shape of A"],
    claim:"For a square matrix, an inverse exists exactly when its columns are independent.",
    trap:["Every square matrix can be undone.","Rows (1, 1) and (2, 2) send both (1, −1) and the zero vector to zero."],
    recall:{column:0,role:"order",prompt:"Which exponent denotes the inverse?"},
    link:["See two inputs coincide","?view=matrix-path&map=collapse&input=kernel&at=1000"]},
  {id:"quadratic",name:"Quadratic form",source:"v^T A v",cells:[{math:row(exp("v","T"),operation("A"),"v")},"Square A with matching vector v","One entry"],
    claim:"Use the same vector on both sides of A. The resulting 1 × 1 matrix is usually read as its scalar entry.",
    trap:["This is a linear function of v.","Replacing v by 2v multiplies the result by 4. A linear function would scale by 2."],
    recall:{column:0,role:"order",prompt:"What sits between the row vector and its original column?"},link:["Read the curvature term",shelfUrl("derivative.hessian")]}
] as const;
export const matrixTable:Reference={id:"operations",columns:["Expression","Required","Output"],rows:operations};
export const shapes=["11","21","22","23","31","32","33","34","41"] as const;

function declare(name:string,size:string){
  if(!shapes.some(s=>s===size))throw new LayoutGap("shape","Choose a listed matrix shape.");
  const rows=Array.from({length:Number(size[0])},(_,i)=>Array.from({length:Number(size[1])},(_,j)=>
    createKpScalarParameter({id:name+i+j,name:name+String(i)+String(j)})));
  return {role:"matrix",value:createKpTypedMatrixFromRows({id:name+"."+size,rows})};
}

export function shapeChecks(a:string,b:string){
  const names=new Map([["A",declare("A",a)],["B",declare("B",b)],["v",declare("v",a[1]+"1")]]);
  return operations.map(operation=>{
    const parsed=readNotation(operation.source,names);
    if(parsed.kind!=="read"||parsed.resolution.kind==="ambiguous")throw new LayoutGap(operation.id,"Check the matrix expression.");
    const r=parsed.resolution;
    return {id:operation.id,formula:projectMath(parsed.written),
      outcome:r.kind==="conflict"?"Undefined":dimensions(r.tree.shape),
      reason:r.kind==="conflict"?r.message:r.tree.condition??operation.claim};
  });
}
