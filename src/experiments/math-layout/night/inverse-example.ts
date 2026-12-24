import {constant} from "../../../math/expression.ts";
import {createKpScalarExpression,createKpTypedMatrix,evaluateKpTypedMatrix} from "../../../math/typed-semantic-math.ts";
import {matrixProduct} from "../../../math/matrix-product.ts";

export type Pair=readonly [number,number];
export type Square=readonly [Pair,Pair];

function matrix(name:string,values:Square){
  const id="inverse."+name;
  const row=(i:0|1)=>{
    const entry=(j:0|1)=>createKpScalarExpression({
      id:id+"."+(i+1)+"."+(j+1),expression:constant(values[i][j])
    });
    return [entry(0),entry(1)] as const;
  };
  return createKpTypedMatrix({id,rows:[row(0),row(1)] as const});
}

function compose(left:ReturnType<typeof matrix>,right:ReturnType<typeof matrix>){
  const product=matrixProduct({id:left.id+".after."+right.id,left,right});
  return {id:product.id,value:evaluateKpTypedMatrix(product.result,{}),
    sources:product.cells.map(c=>c.dot.pairs.map(p=>[p.left.id,p.right.id]))};
}

export function apply(m:Square,[x,y]:Pair):Pair{
  const dot=([a,b]:Pair)=>a*x+b*y;
  return [dot(m[0]),dot(m[1])];
}
export const A=[[1,1],[0,1]] as const;
export const B=[[1,-1],[0,1]] as const;
export const singular=[[1,1],[2,2]] as const;
export const sensitive=[[1,1],[1,1+1/1024]] as const;
export const identity=[[1,0],[0,1]] as const;
const a=matrix("A",A),b=matrix("B",B);
export const maps={shear:a,inverse:b,collapse:matrix("collapse",singular)};
export const both=[compose(a,b),compose(b,a)];
export const transfer=[[1,-2],[0,1]] as const;
export const undo=[[1,2],[0,1]] as const;
const c=matrix("C",transfer),d=matrix("D",undo);
export const answer=[compose(c,d),compose(d,c)];
