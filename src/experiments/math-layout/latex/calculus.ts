import { LatexParseError } from "../../../math/latex-parser.ts";
import type { Name,Span,Written } from "./written.ts";

type Differential=Span & {glyph:"d"|"∂"|"upright"};
type Direction=Span & {variable:Name;degree:number;marker:Differential;power?:Span};
export type Integral=Span & {
  kind:"integral";operator:Span;variable:Name;differential:Differential;
  limits?:{lower:Written;upper:Written};body:Written;implicitOne:boolean;
};
export type Limit=Span & {
  kind:"limit";operator:Span;variable:Name;arrow:Span;target:Written;
  side:"both"|"left"|"right";sideSpan?:Span;body:Written;
};
export type Derivative=Span & {
  kind:"derivative";style:"ordinary"|"partial";form:"operator"|"quotient";
  operator:Span;marker:Differential;order:number;orderSpan?:Span;
  directions:readonly Direction[];body:Written;
};
export type Calculus=Integral|Limit|Derivative;

function issue(at:Span,expected:string):never{
  throw new LatexParseError("Expected "+expected+".",at.start,expected);
}

function degree(w:Written|undefined){
  if(!w)return 1;
  if(w.kind!=="number"||!/^[1-9]$/.test(w.literal))issue(w,"a derivative order from 1 to 9");
  return Number(w.literal);
}
function power(w:Written){
  return w.kind==="script"&&!w.sub?{base:w.base,exponent:w.sup}:{base:w,exponent:undefined};
}
function differential(w:Written):Differential|undefined{
  const {start,end}=w;
  if(w.kind==="name"&&w.name==="d")return {start,end,glyph:"d"};
  if(w.kind==="symbol"&&w.name!=="∞")return {start,end,glyph:w.name};
  return undefined;
}
function factors(w:Written):Written[]{
  return w.kind==="pair"&&w.op==="adjacent"?[...factors(w.left),...factors(w.right)]:[w];
}

// Recognize the conventional forms on the parsed fraction. A literal
// product d·x in the denominator remains a product. No source rewriting
// or second tokenization is needed to decide which spelling was supplied.
export function derivative(start:number,end:number,top:Written,bottom:Written,argument:()=>Written):Derivative|undefined{
  const sign=top.kind==="pair"&&top.op==="adjacent"?top.left:top;
  const first=power(sign);
  const marker=differential(first.base);
  if(!marker)return;
  const terms=factors(bottom);
  const firstBelow=differential(terms[0]!);
  if(!firstBelow&&marker.glyph==="d"&&terms[0]!.kind!=="symbol")return;
  if(!firstBelow||terms.length<2){
    if(marker.glyph==="d"&&terms.length===1&&firstBelow?.glyph==="d")return;
    issue(bottom,"a differential followed by its variable");
  }
  const partial=marker.glyph==="∂";
  const order=degree(first.exponent);
  const directions:Direction[]=[];
  for(let i=0;i<terms.length;i+=2){
    const at=terms[i]!,raw=terms[i+1];
    const op=differential(at);
    if(!op||(op.glyph==="∂")!==partial)issue(at,"matching ordinary or partial differentials");
    if(!raw)issue(at,"a variable after the differential");
    const {base,exponent}=power(raw);
    if(base.kind!=="name")issue(raw,"a variable of differentiation");
    directions.push({variable:base,degree:degree(exponent),marker:op,start:at.start,end:raw.end,
      ...(exponent?{power:exponent}:{})});
  }
  if(!partial&&directions.length!==1)issue(bottom,"one direction for an ordinary derivative");
  if(directions.reduce((sum,d)=>sum+d.degree,0)!==order)
    issue(bottom,"the same total order above and below the bar");
  const inNumerator=top.kind==="pair"&&top.op==="adjacent";
  const body=inNumerator?top.right:argument();
  return {kind:"derivative",start,end:inNumerator?end:body.end,style:partial?"partial":"ordinary",
    form:inNumerator?"quotient":"operator",operator:{start,end},marker,order,
    ...(first.exponent?{orderSpan:first.exponent}:{}),directions,body};
}

export function infiniteTarget(w:Written){
  return w.kind==="symbol"&&w.name==="∞"||w.kind==="negate"&&w.body.kind==="symbol"&&w.body.name==="∞";
}

export function description(w:Calculus){
  switch(w.kind){
    case "integral":return w.limits?
      "The differential binds "+w.variable.name+" in the integrand. Both endpoints use the outer context.":
      "Integrate with respect to "+w.variable.name+". An antiderivative can still depend on this variable and has a free constant.";
    case "limit":
      if(infiniteTarget(w.target))return "The variable "+w.variable.name+
        (w.target.kind==="negate"?" decreases without bound.":" increases without bound.");
      return "The variable "+w.variable.name+" approaches the target "+
      (w.side==="both"?"from both sides.":"from the "+w.side+".")+" The target is outside its scope.";
    case "derivative":return (w.style==="partial"?"Partial":"Ordinary")+" derivative of order "+w.order+
      " with respect to "+w.directions.map(d=>d.variable.name+(d.degree>1?" ("+d.degree+" times)":"")).join(", ")+".";
  }
}
