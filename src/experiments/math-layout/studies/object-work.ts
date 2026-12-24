import {coefficient,signals,type Complex} from "../night/four-sample.ts";
import {surfaces} from "../course/hessian-table.ts";
import {LayoutGap} from "../layout-values.ts";
import {row,exp,part,type Form} from "../course/catalog.ts";

function exact({re,im}:Complex){
  if(!im)return String(re).replace("-","−");
  const signed=im<0?"−":re?"+":"";
  return (re||"")+signed+(Math.abs(im)===1?"":Math.abs(im))+"i";
}
export function contribution(signal:string,k:number){
  const source=signals.find(s=>s.id===signal);
  if(!source)throw new LayoutGap("signal","Choose four samples from the shelf.");
  const value=coefficient(source,k);
  const rows=value.steps.map(step=>[String(step.n),String(step.value).replace("-","−"),exact(step.unit),exact(step.term),exact(step.after)]);
  return {rows,value,label:"X"+String.fromCharCode(8320+k)+" = "+exact(value.sum)+", magnitude "+value.magnitude+
    (value.phase===null?". Phase is undefined at zero.":".")};
}

export const directions=[{a:1,b:1},{a:1,b:-1},{a:1,b:0},{a:0,b:1}] as const;
export function quadraticForm(a:number,b:number){
  const example=surfaces.find(s=>s.id==="mixed");
  if(!example||!directions.some(u=>u.a===a&&u.b===b))
    throw new LayoutGap("u","Choose one of the listed directions.");
  const {matrix}=example;
  const pure=matrix[0]![0]!*a*a+matrix[1]![1]!*b*b;
  const mixed=(matrix[0]![1]!+matrix[1]![0]!)*a*b;
  const role=(i:number,j:number)=>part(i===j?"diagonal":"mixed",String(matrix[i]![j]!),"example."+i+j);
  const forms:Form[]=[
    ["For f(x,y) = x² + 2xy + 2y²",row("H=",{matrix:matrix.map((r,i)=>r.map((_,j)=>role(i,j)))})],
    ["For u = ("+a+", "+b+")ᵀ",row(exp("u","T"),"Hu=",part("diagonal",String(pure)),
      part("mixed",(mixed<0?"":"+")+mixed),"=",String(pure+mixed))]
  ];
  return {forms,pure,mixed,total:pure+mixed,example};
}
