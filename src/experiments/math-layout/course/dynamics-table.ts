import type { Notation } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { exp,frac,part,row,shelfUrl } from "./catalog.ts";
import { response } from "./damped.ts";
import { inWindow } from "./orbit.ts";
import type { Reference,ReferenceRow } from "./reference.ts";

type Example=Pick<ReferenceRow,"name"|"claim"|"trap">&{
  equation:Notation;result:string;prompt:string;
}&({id:"decay"|"logistic";order:1}|{id:"free"|"light"|"critical"|"heavy";order:2;zeta:number});

const first=exp("y","′"),second=exp("y","′′");
const term=(n:Notation)=>part("term",n);
const linear=(c:Notation)=>row(second,"+",term(row(c,first)),"+",exp("r"),"y=0");

export const equations:readonly Example[]=[
  {id:"decay",name:"Decay",order:1,equation:row(first,"=",term("-ry")),
    result:"Tends to zero",prompt:"What gives the rate of decrease?",
    claim:"The drop per unit time is proportional to the value still present. Starting from 1 the solution is exp(−rt).",
    trap:["After time 1/r, the value is zero.","The initial tangent reaches zero there. The actual value is exp(−1), still positive."]},
  {id:"logistic",name:"Logistic growth",order:1,equation:row(first,"=ry",term({parentheses:row("1-",frac("y","2"))})),
    result:"Tends to 2",prompt:"What factor slows the growth as y approaches 2?",
    claim:"The fractional growth rate falls as the value approaches 2. Starting from 1 the solution is 2/(1 + exp(−rt)).",
    trap:["Doubling r doubles the limiting value.","At y = 2 the growth factor vanishes at either rate. The limit remains 2."]},
  {id:"free",name:"Undamped",order:2,zeta:0,equation:row(second,"+",term(row(exp("r"),"y")),"=0"),
    result:"Repeats every 2π/r",prompt:"Which term restores y toward equilibrium?",
    claim:"The solution cos(rt) oscillates between −1 and 1. At zero the slope has its greatest magnitude.",
    trap:["Zero initial slope means the system stays still.","The initial acceleration is −r², which starts the motion immediately."]},
  {id:"light",name:"Light damping",order:2,zeta:.25,equation:linear(frac("r","2")),
    result:"Oscillates with decay",prompt:"Which term removes energy from the oscillation?",
    claim:"The roots have nonzero imaginary parts and negative real parts. The oscillation is bounded by a shrinking envelope.",
    trap:["Any positive damping prevents a crossing.","The coefficient r/2 is below 2r. The solution still changes sign repeatedly."]},
  {id:"critical",name:"Critical damping",order:2,zeta:1,equation:linear("2r"),
    result:"Approaches zero from above",prompt:"Which term makes the characteristic roots coincide?",
    claim:"One repeated root −r gives the solution (1 + rt) exp(−rt) for this release.",
    trap:["A repeated root leaves only one independent solution.","Both exp(−rt) and t exp(−rt) solve the equation. The slope condition uses both."]},
  {id:"heavy",name:"Heavy damping",order:2,zeta:2,equation:linear("4r"),
    result:"Has a slower tail than critical",prompt:"Which term gives two distinct negative real roots here?",
    claim:"The slow exponential has rate (2 − √3)r, smaller than the critical rate r. It dominates at late times.",
    trap:["More damping always shortens the return.","Increasing the damping past critical gives a slower final approach for this release."]}
];

export function evolution(id:string,r:number){
  const law=equations.find(e=>e.id===id);
  if(!law)throw new LayoutGap("equation","Choose a listed evolution.");
  if(!Number.isFinite(r)||r<.5||r>2.5)throw new LayoutGap("rate","Choose a rate between 0.5 and 2.5.");
  const at=(time:number)=>{
    const t=inWindow(time);
    if(law.order===2){
      const {x:y,v}=response(r,law.zeta,t,1,0);
      return {y,v,a:-2*r*law.zeta*v-r*r*y};
    }
    const f=Math.exp(-r*t);
    if(id==="decay")return {y:f,v:-r*f,a:r*r*f};
    const y=2/(1+f),v=r*y*(1-y/2);
    return {y,v,a:r*v*(1-y)};
  };
  return {law,at};
}

export const dynamics:Reference={id:"dynamics",columns:["Equation","Initial data","Later behavior"],
  rows:equations.map(e=>({id:e.id,name:e.name,cells:[{math:e.equation},e.order===1?"y(0) = 1":"y(0) = 1, y′(0) = 0",e.result],
    claim:e.claim,trap:e.trap,recall:{column:0,role:"term",prompt:e.prompt},
    ...e.order===1?{}:{link:e.id==="free"?["Open the oscillator",shelfUrl("spring.equation")] as const:
      ["Try a different release","?view=loss&level=equation&zeta="+e.zeta] as const}
  }))};
