import { LayoutGap } from "../layout-values.ts";
import { checkedSpring,instant,inWindow,validSetting,type Spring } from "./orbit.ts";

export const cases = { both:"Both modes", same:"Together", opposite:"Opposite" } as const;
export type Selection=keyof typeof cases;
export function selection(value:string|null):Selection{
  if(value===null||value==="both")return "both";
  if(value==="same"||value==="opposite")return value;
  throw new LayoutGap("mode","Choose both, same or opposite.");
}

function mode(w:number,x:number,v:number){
  const amplitude=Math.hypot(x,v/w);
  return {w,amplitude,at(t:number){
    const a=Math.cos(w*t),b=Math.sin(w*t);
    return {x:x*a+v*b/w,v:v*a-x*w*b};
  }};
}

export function coupled(settings:Spring,bridge:number,otherM=0,otherV=0) {
  const s=checkedSpring(settings);
  const k=s.rateNPerM,m=s.massKg;
  validSetting("startM",otherM);validSetting("speedMPerS",otherV);
  if(!Number.isFinite(bridge)||bridge<0||bridge>10)
    throw new LayoutGap("bridge","Choose middle stiffness from 0 to 10 N/m.");
  // The basis (1,1), (1,-1) has squared length two. Projection uses
  // half the sum and half the difference for both initial conditions.
  const same=mode(Math.sqrt(k/m),(s.startM+otherM)/2,(s.speedMPerS+otherV)/2);
  const opposite=mode(Math.sqrt((k+2*bridge)/m),(s.startM-otherM)/2,(s.speedMPerS-otherV)/2);
  const range=Math.max(.5,same.amplitude+opposite.amplitude);
  const at=(t:number,active:Selection="both")=>{
    inWindow(t);
    const common=same.at(t),relative=opposite.at(t);
    const a=active==="opposite"?{x:0,v:0}:common;
    const b=active==="same"?{x:0,v:0}:relative;
    const x1=a.x+b.x,x2=a.x-b.x;
    const connection=bridge*(x2-x1);
    const left=instant(s,t,x1,a.v+b.v,0,0,connection);
    const right=instant(s,t,x2,a.v-b.v,0,0,-connection);
    const shared=.5*bridge*(x2-x1)**2;
    return {t,a,b,left,right,shared,total:left.total+right.total+shared};
  };
  return {s,same,opposite,bridge,otherM,otherV,at,range};
}
export type Pair=ReturnType<typeof coupled>;
export type PairFrame=ReturnType<Pair["at"]>;
