import { add,compileExpression,compileGradient,constant,multiply,power } from "../../../math/expression.ts";
import { createKpScalarExpression,createKpScalarParameter,defineKpTypedFunction,deriveKpHessian,evaluateKpTypedMatrix } from "../../../math/typed-semantic-math.ts";
import { LayoutGap } from "../layout-values.ts";
import { quartic,type Sign } from "../night/fourth-order.ts";
import type { Notation } from "../cases.ts";
import { exp,part,row,shelfUrl } from "./catalog.ts";
import type { Reference } from "./reference.ts";

const origin={x:0,y:0};
const X=createKpScalarParameter({id:"xy.x",name:"x"}),Y=createKpScalarParameter({id:"xy.y",name:"y"});
const x=X.expression,y=Y.expression;
type Matrix=readonly (readonly number[])[];
export function classify(matrix:Matrix){
  const [[a,b]=[],[c,d]=[]]=matrix;
  if(matrix.length!==2||matrix.some(r=>r.length!==2||!r.every(Number.isFinite))||b!==c)
    throw new LayoutGap("H","Use a real symmetric 2 × 2 Hessian.");
  const determinant=a!*d!-b!*c!;
  const test=determinant<0?"Saddle":!determinant?"Inconclusive":a!>0?"Strict minimum":"Strict maximum";
  return {determinant,test};
}
function quadratic(id:string,a:number,b:number,c:number,notation:Notation){
  const source=defineKpTypedFunction({id,name:"f",parameters:[X,Y] as const,
    output:createKpScalarExpression({id:id+".value",expression:add(multiply(constant(a),power(x,2)),
      multiply(constant(b),x,y),multiply(constant(c),power(y,2)))})});
  const hessian=deriveKpHessian({id:id+".H",source});
  const matrix=evaluateKpTypedMatrix(hessian.matrix,origin);
  const gradient=compileGradient(source.output.expression,["x","y"]).map(g=>g(origin));
  const {test}=classify(matrix);
  return {id,notation,source,hessian,matrix,gradient,verdict:test,evaluate:compileExpression(source.output.expression)};
}
function fourth(id:string,a:Sign){
  const q=quartic(a);
  const notation=a===0?exp("x"):row(exp("x"),a>0?"+":"-",exp("y","4"));
  return {id,notation,source:q.source,hessian:q.hessian,matrix:q.matrix,
    gradient:q.gradient,verdict:q.verdict,evaluate:compileExpression(q.source.output.expression)};
}
const items=[
  {name:"Bowl",...quadratic("bowl",1,0,1,row(exp("x"),"+",exp("y"))),
    reason:"The sum of the two squares is strictly positive away from the origin.",
    wrong:"A zero gradient means the function stays flat.",why:"At (0, t) the value grows like t² even though the derivative at zero vanishes."},
  {name:"Cap",...quadratic("cap",-1,0,-1,row("-",exp("x"),"-",exp("y"))),
    reason:"Both curvatures are negative. The Hessian has positive determinant and a negative first diagonal entry.",
    wrong:"A positive determinant alone means a minimum.",why:"The negative diagonal entries here make the function decrease along both axes."},
  {name:"Mixed",...quadratic("mixed",1,2,2,row(exp("x"),"+2xy+2",exp("y"))),
    reason:"Regroup as (x + y)² + y². Both squares vanish together only at the origin.",
    wrong:"A nonzero mixed partial always creates a saddle.",why:"The mixed entries are both 2, but the two squares show that the origin is a strict minimum."},
  {name:"Opposite signs",...quadratic("saddle",1,0,-1,row(exp("x"),"-",exp("y"))),
    reason:"Along x the values are positive away from zero. Along y they are negative. The determinant is negative.",
    wrong:"A zero gradient is enough for an extremum.",why:"Moving along the two axes changes the height in opposite directions."},
  {name:"Positive fourth",...fourth("positive",1),reason:"The Hessian misses y⁴. The full sum x² + y⁴ is positive at every nonzero input.",
    wrong:"A zero determinant rules out a strict minimum.",why:"The y direction grows at fourth order. Only the origin makes both terms zero."},
  {name:"Flat line",...fourth("flat",0),reason:"The whole line x = 0 has the same minimum value. Every neighborhood contains another minimizer.",
    wrong:"The minimum must be unique.",why:"Every point (0, t) gives zero."},
  {name:"Negative fourth",...fourth("negative",-1),reason:"The x axis gives positive values and the y axis gives negative values arbitrarily close to the origin.",
    wrong:"A positive semidefinite Hessian guarantees a local minimum.",why:"The negative fourth power is invisible in the second derivatives at the origin."}
];
export const surfaces=items.map(item=>{
  if(item.gradient.some(v=>v!==0))throw new LayoutGap(item.id,"First check the stationary point.");
  const {matrix:H}=item,{determinant,test}=classify(H);
  function slice(t:number,direction:string){
    if(!Number.isFinite(t)||Math.abs(t)>1||!["x","y","both"].includes(direction))
      throw new LayoutGap("slice","Choose the x axis, y axis or diagonal with −1 ≤ t ≤ 1.");
    const x=direction==="y"?0:t,y=direction==="x"?0:t;
    const estimate=.5*(H[0]![0]!*x*x+2*H[0]![1]!*x*y+H[1]![1]!*y*y);
    return {x,y,estimate,height:item.evaluate({x,y})};
  }
  return {...item,test,determinant,slice};
});
export const hessianTable:Reference={id:"hessian",columns:["Function","Hessian at zero","Test at zero","Full result"],
  rows:surfaces.map(s=>({id:s.id,name:s.name,
    cells:[{math:s.notation},{math:{matrix:s.matrix.map((r,i)=>r.map((v,j)=>part(["xx","xy","yx","yy"][2*i+j]!,String(v))))}},
      s.test,s.verdict],
    claim:s.reason,trap:[s.wrong,s.why],recall:{column:1,role:"yy",prompt:"What is the second partial with respect to y at the origin?"},
    link:["Read the Hessian by role",shelfUrl("derivative.hessian","diagonal")]}))};
