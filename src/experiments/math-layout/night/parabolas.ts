import { kpGraph2DQuadraticTranslationRequest } from "../../../domain-ir/graph-2d-function-generation-request.ts";
import {compileKpGraph2DQuadraticTranslation} from "../../../semantic/graph-2d-quadratic-translation-trace.ts";
import {add,compileExpression,constant,multiply,power,variable} from "../../../math/expression.ts";
import { LayoutGap } from "../layout-values.ts";

function accepted(){
  const result=compileKpGraph2DQuadraticTranslation(kpGraph2DQuadraticTranslationRequest);
  if(result.status==="repair-required")throw new LayoutGap("quadratic",result.diagnostics[0]!.message);
  return result.trace;
}
export const trace=accepted();
export type Experiment="trace"|"table";
export const tracePoints=trace.source.points.map(a=>{
  const b=trace.target.points.find(p=>p.id===a.id);
  if(!b||a.parameter!==b.parameter||a.y!==b.y)
    throw new LayoutGap(a.id,"The translated point has no corresponding parameter.");
  return {a,b};
});
export function quadratic(h:number,k:number){
  if(!Number.isFinite(h)||!Number.isFinite(k))throw new LayoutGap("vertex","Choose a finite vertex.");
  const linear=-2*h,intercept=h*h+k;
  return {h,k,linear,intercept,at:(x:number)=>(x-h)**2+k,expand:(x:number)=>x*x+linear*x+intercept};
}
const x=variable("x"),unit=constant(1);
const repeated=add(x,unit);
export const expansion=[
  {label:"(x + 1)²",expression:power(repeated,2)},
  {label:"x² + x + x + 1",expression:add(power(x,2),x,x,unit)},
  {label:"x² + 2x + 1",expression:add(power(x,2),multiply(constant(2),x),unit)}
].map(step=>({...step,read:compileExpression(step.expression)}));

export const stationary=quadratic(-1,0);
export function sampleGraphs(experiment:Experiment,p:number){
  if(!["trace","table"].includes(experiment)||!Number.isFinite(p)||p<0||p>1)
    throw new LayoutGap("quadratic","Choose the horizontal trace or the separate table case and a valid time.");
  const step=p<.25?0:p<.75?1:2;
  const reference=experiment==="trace";
  const shift=reference?trace.target.horizontalShift*p:3*Math.min(2*p,1);
  const level=reference?trace.target.verticalShift:2*Math.max(p*2-1,0);
  const shifted=quadratic(shift,level);
  const points=tracePoints.map(({a,b})=>({
    id:reference?a.id:"table."+a.parameter,offset:a.parameter,
    x:reference?a.x+(b.x-a.x)*p:a.parameter+shift,y:a.y+level
  }));
  return {step,expression:expansion[step]!,source:reference?trace.id:"table.right-three.up-two",
    shifted,points};
}
