import {compileExpression,cos,negate,sin,variable,type MathExpression} from "../../../math/expression.ts";
import {createKpScalarExpression,createKpTypedMatrix} from "../../../math/typed-semantic-math.ts";
import {matrixProduct} from "../../../math/matrix-product.ts";
import {part,row} from "../course/catalog.ts";
import type {Notation} from "../cases.ts";
import {LayoutGap} from "../layout-values.ts";

const angle=variable("theta");
const cell=(id:string,expression:MathExpression)=>createKpScalarExpression({id,expression});
export const rotation=createKpTypedMatrix({id:"rotation",rows:[
  [cell("cosine",cos(angle)),cell("opposite",negate(sin(angle)))],
  [cell("sine",sin(angle)),cell("diagonal",cos(angle))]
]});
const input=createKpTypedMatrix({id:"input",rows:[
  [cell("horizontal",variable("x"))],[cell("vertical",variable("y"))]
]});
const product=matrixProduct({id:"turn",left:rotation,right:input});
// Compile once for the whole passage. The two coordinates are dot products
// of the same rows the reader sees, even for a non-basis input.
const horizontal=compileExpression(product.result.rows[0]![0]!.expression);
const vertical=compileExpression(product.result.rows[1]![0]!.expression);
const coefficients=rotation.rows.flat().map(v=>({id:v.id,read:compileExpression(v.expression)}));

export function turn(degrees:number,x=1,y=0){
  if(!(degrees>=0&&degrees<=90&&Number.isFinite(x)&&Number.isFinite(y)))
    throw new LayoutGap("turn","Use a finite point and an angle from 0 to 90 degrees.");
  const theta=degrees*Math.PI/180,scope={theta,x,y};
  const point={x:horizontal(scope),y:vertical(scope)};
  const entries=coefficients.map(({id,read})=>({id,value:read(scope)}));
  // The first column is the image of 1 on the complex plane.
  const c=entries[0]!.value,s=entries[2]!.value;
  const complex={real:c*x-s*y,imaginary:s*x+c*y};
  return {degrees,theta,point,complex,entries};
}

// This example admits exactly the terms in the displayed operator.
function term(expr:MathExpression):Notation{
  if(expr.kind==="negate")return row("-",term(expr.value));
  if((expr.kind==="cos"||expr.kind==="sin")&&expr.value.kind==="variable"&&expr.value.name==="theta")
    return row({fn:expr.kind},"θ");
  throw new LayoutGap("rotation","Expected a signed sine or cosine of the angle.");
}
const column=(a:Notation,b:Notation):Notation=>({matrix:[[a],[b]]});
export function action(form:"symbols"|"numbers"){
  const slot=(id:string,expr:MathExpression)=>part(id,form==="symbols"?term(expr):
    expr.kind==="negate"?"-0.000":"0.000");
  const cells=rotation.rows.map(r=>r.map(v=>slot(v.id,v.expression)));
  return row({matrix:cells},column("1","0"),"=",column(
    slot("abscissa",rotation.rows[0]![0]!.expression),
    slot("ordinate",rotation.rows[1]![0]!.expression)));
}
export const quarter=row({matrix:rotation.rows.map(r=>r.map(v=>
  String(Math.round(compileExpression(v.expression)({theta:Math.PI/2})))))},
  column("x","y"),"=",column("-y","x"));
export const complexTurn=row("i",{parentheses:"x+iy"},"=","-y+ix");

export const numberText=(value:number)=>String(Number(value.toFixed(3))).replace("-","−");
export function coordinates(state:ReturnType<typeof turn>){
  const {degrees,point,complex}=state;
  const a=numberText(complex.real),b=numberText(complex.imaginary);
  const magnitude=numberText(Math.abs(complex.imaginary));
  const ib=(magnitude==="1"?"":magnitude)+"i";
  return {degrees:numberText(degrees)+"°",x:numberText(point.x),y:numberText(point.y),
    z:b==="0"?a:a==="0"?(complex.imaginary<0?"−":"")+ib:a+(complex.imaginary<0?" − ":" + ")+ib};
}

export const passages=[
  {id:"question",kind:"read",focus:"question"},
  {id:"start",kind:"introduce",focus:"point"},
  {id:"column",kind:"explain",focus:"column"},
  {id:"turn",kind:"transform",focus:"projections"},
  {id:"compare",kind:"compare",focus:"product"}
] as const;
type Passage=typeof passages[number];
export function scene(id:Passage["id"],fraction:number){
  const passage=passages.find(p=>p.id===id);
  if(!passage||!Number.isFinite(fraction)||fraction<0||fraction>1)
    throw new LayoutGap("rotation","Locate a passage and a fraction of the turn.");
  const degrees=passage.kind==="transform"?90*fraction:passage.kind==="compare"?90:0;
  return {passage,state:turn(degrees)};
}
