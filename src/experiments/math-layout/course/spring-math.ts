import { storedEnergy } from "./energy.ts";
import { add, compileExpression, cos, differentiate, divide, multiply as times,
  negate, power, sin, variable as v, type MathExpression } from "../../../math/expression.ts";
import { LayoutGap } from "../layout-values.ts";
import type { Instant } from "./orbit.ts";
import type { Run } from "./spring-run.ts";

export const dictionary={
  t:["t","Elapsed time","s","The time on all three horizontal axes, measured from the release."],
  x:["x","Displacement","m","A signed distance from equilibrium. A negative value puts the mass on the left."],
  v:["v","Velocity","m/s","A signed rate of motion. Speed uses its magnitude and ignores direction."],
  a:["a","Acceleration","m/s²","The rate of change of velocity. Its sign gives the direction of the net force."],
  k:["k","Stiffness","N/m","How much extra restoring force a metre of stretch would require in this linear model."],
  m:["m","Mass","kg","Inertia. The same net force gives a smaller acceleration with a larger mass."],
  F:["F","Spring force","N","The horizontal pull or push exerted by the spring. It points back toward zero."],
  E:["E","Mechanical energy","J","Motion and elastic deformation both store energy. The units are joules."],
  w:["ω","Natural angular frequency","rad/s","One full cycle takes 2π radians. Divide this angular rate by 2π for cycles per second."],
  x0:["x₀","Initial displacement","m","The subscript 0 specifies the value of x at release, when t = 0."],
  v0:["v₀","Initial velocity","m/s","A push at the start. This sets the sine contribution, including its sign."]
} as const;
export type SymbolName=keyof typeof dictionary;
export function symbolFor(text:string):SymbolName{
  if(Object.hasOwn(dictionary,text))return text as SymbolName;
  throw new LayoutGap("name","Choose a symbol present in the spring dictionary.");
}

const x=v("x"), m=v("m"), k=v("k"), w=v("w"), t=v("t");
const phase=times(w,t);
const displacement=add(times(v("x0"),cos(phase)),times(divide(v("v0"),w),sin(phase)));
const velocity=differentiate(displacement,"t");
export const fromSolution={velocity:compileExpression(velocity),acceleration:compileExpression(differentiate(velocity,"t"))};
export const relations={
  force:{left:"F",right:negate(times(k,x))},
  energy:{left:"E",right:add(storedEnergy.kinetic.expression,storedEnergy.elastic.expression)},
  rate:{left:"a",right:negate(times(divide(k,m),x))},
  frequency:{left:"w",right:power(divide(k,m),.5)},
  solution:{left:"x",right:displacement}
} as const;
export type Relation=keyof typeof relations;

export function scope(run:Run,frame:Instant):Record<SymbolName,number>{
  const {s}=run;
  return {t:frame.t,x:frame.x,v:frame.v,a:frame.a,k:s.rateNPerM,m:s.massKg,F:frame.restoring,
    E:frame.total,w:run.omega,x0:s.startM,v0:s.speedMPerS};
}

// Keep the ordinary expression object evaluable and give each visible
// occurrence its semantic name, including those inside scripts.
function token(name:SymbolName) {
  const base=`<mi data-symbol="${name}">${dictionary[name][0][0]}</mi>`;
  return name==="x0"||name==="v0" ? `<msub>${base}<mn>0</mn></msub>` : base;
}
const fenced=(arg:string)=>`<mrow><mo>(</mo>${arg}<mo>)</mo></mrow>`;
function math(e:MathExpression):string{
  const child=(p:MathExpression)=>p.kind==="add"?fenced(math(p)):math(p);
  switch(e.kind){
    case "constant":return `<mn>${e.value}</mn>`;
    case "variable":return token(symbolFor(e.name));
    case "add":return "<mrow>"+e.terms.map(math).join("<mo>+</mo>")+"</mrow>";
    case "multiply":return "<mrow>"+e.factors.map(child).join("<mo>⁢</mo>")+"</mrow>";
    case "negate":return `<mrow><mo>−</mo>${child(e.value)}</mrow>`;
    case "power":return e.exponent===.5?`<msqrt>${math(e.base)}</msqrt>`:
      `<msup>${child(e.base)}<mn>${e.exponent}</mn></msup>`;
    case "divide":return `<mfrac>${math(e.numerator)}${math(e.denominator)}</mfrac>`;
    case "sin":case "cos":return `<mrow><mi>${e.kind}</mi><mo>⁡</mo>${fenced(math(e.value))}</mrow>`;
  }
}

export function formula(id:Relation) {
  const {left,right}=relations[id];
  const rates=id==="rate"?`${token("v")}<mo>=</mo><mfrac><mrow><mi>d</mi>${token("x")}</mrow>
    <mrow><mi>d</mi>${token("t")}</mrow></mfrac><mspace width="1em"/>`:"";
  const acceleration=id==="rate"?`<mfrac><mrow><msup><mi>d</mi><mn>2</mn></msup>${token("x")}</mrow>
    <mrow><mi>d</mi><msup>${token("t")}<mn>2</mn></msup></mrow></mfrac><mo>=</mo>`:"";
  const argument=id==="solution"?fenced(token("t")):"";
  return `<math display="block"><mrow>${rates}${token(left)}${argument}<mo>=</mo>${acceleration}${math(right)}</mrow></math>`;
}
