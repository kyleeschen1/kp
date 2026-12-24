import { LayoutGap } from "../layout-values.ts";
import type { Relation } from "./spring-math.ts";

export const skills={
  signs:"signed quantities",algebra:"algebra",energy:"energy",trig:"sine and cosine",
  calculus:"derivatives",ode:"initial value problems",vectors:"vectors",linear:"matrix algebra"
} as const;
export type Skill=keyof typeof skills;
export const levels={
  observe:{name:"First encounter",knows:["signs"]},
  energy:{name:"Algebra and energy",knows:["signs","algebra","energy"]},
  calculus:{name:"Calculus",knows:["signs","algebra","energy","calculus"]},
  equation:{name:"Differential equations",knows:["signs","algebra","energy","trig","calculus","ode"]},
  engineering:{name:"Engineering",knows:["signs","algebra","energy","trig","calculus","ode","vectors","linear"]}
} as const satisfies Record<string,{name:string;knows:readonly Skill[]}>;
export type Level=keyof typeof levels;
export function levelFrom(value:string|null):Level{
  if(value===null)return "energy";
  if(Object.hasOwn(levels,value))return value as Level;
  throw new LayoutGap("level","Choose one of the available backgrounds.");
}

export type Section = "observe" | Relation;
export type SpringStep={
  name:string; text:string; uses:readonly Skill[]; after:readonly Section[];
};
export const explanations:Record<Section,SpringStep>={
  observe:{name:"Read the direction",uses:["signs"],after:[],
    text:"Left is negative. At a turning point the speed is zero for an instant. The spring still pulls toward the center, so the mass reverses. At the center the relaxed spring exerts no force."},
  force:{name:"Read the minus sign",uses:["algebra"],after:["observe"],
    text:"Each metre of stretch adds k newtons of restoring force. The minus sign makes the force point toward equilibrium, on either side."},
  energy:{name:"Account for the speed",uses:["energy","algebra"],after:["observe"],
    text:"The first term is kinetic energy. The second is energy in the spring. With no drag or external force the sum stays fixed. At x = 0 all the energy is kinetic, so speed is greatest."},
  rate:{name:"Connect the slopes",uses:["calculus","algebra"],after:["force"],
    text:"The slope of the position curve gives velocity. Its next derivative gives acceleration. Divide F = −kx by the mass to see why the acceleration graph is an inverted copy of position."},
  frequency:{name:"Find the natural rate",uses:["trig","algebra","calculus"],after:["force"],
    text:"Taking two time derivatives of a cosine introduces a factor of −ω². Set ω² equal to k/m so the cosine satisfies the acceleration law. A full turn takes 2π/ω seconds."},
  solution:{name:"Use both initial values",uses:["ode","trig","calculus"],after:["rate","frequency"],
    text:"At time zero cosine gives 1 and sine gives 0. The derivative of the sine term supplies v₀. Both terms solve the same linear equation, so their sum does too."}
};
export const sectionOrder:readonly Section[]=["observe","force","energy","rate","frequency","solution"];
export function available(knows:readonly Skill[]) {
  const steps:Section[]=[];
  const missing=new Map<Section,string[]>();
  for(const id of sectionOrder){
    const spec=explanations[id];
    const needs:string[]=[
      ...spec.uses.filter(k=>!knows.includes(k)).map(k=>skills[k]),
      ...spec.after.filter(k=>!steps.includes(k)).map(k=>explanations[k].name)
    ];
    if(!needs.length)steps.push(id);else missing.set(id,needs);
  }
  return {steps,missing};
}
