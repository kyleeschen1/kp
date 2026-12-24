import { LayoutGap } from "../layout-values.ts";
import { checkedSpring, controls, free, horizon, keys, standard, validSetting, type Instant, type Spring } from "./orbit.ts";

export const quantities={
  x:{name:"Position",unit:"m"},
  v:{name:"Velocity",unit:"m/s"},
  a:{name:"Acceleration",unit:"m/s²"}
} as const;
export type Quantity=keyof typeof quantities;
export const traces:readonly Quantity[]=["x","v","a"];

export function decimal(search:URLSearchParams,name:string,initial:number,min:number,max:number,step:number){
  const raw=search.getAll(name);
  if(!raw.length)return initial;
  const value=Number(raw[0]);
  if(raw.length!==1||!/^[-+]?(\d+(\.\d*)?|\.\d+)$/.test(raw[0]!)||value<min||value>max||
    Math.abs((value-min)/step-Math.round((value-min)/step))>1e-7)
    throw new LayoutGap(name,`Choose a value from ${min} to ${max} in steps of ${step}.`);
  return value;
}

export function release(search:URLSearchParams) {
  const settings={...standard};
  for(const k of keys){
    const values=search.getAll(k);
    if(!values.length)continue;
    if(values.length!==1||!/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(values[0]!))
      throw new LayoutGap(k,"Supply one decimal number for "+controls[k].label.toLowerCase()+".");
    const v=validSetting(k,Number(values[0]));
    const {min,step}=controls[k];
    if(Math.abs((v-min)/step-Math.round((v-min)/step))>1e-6)
      throw new LayoutGap(k,"Use increments of "+step+" "+controls[k].unit+".");
    settings[k]=v;
  }
  return checkedSpring(settings);
}

export function address(s:Spring,p:number,search:URLSearchParams) {
  const params=new URLSearchParams(search);
  for(const k of keys)params.set(k,String(s[k]));
  params.set("at",String(Math.round(p*1000)));
  return "?"+params;
}

export function sampleTraces(at:(t:number)=>Instant){
  const points=Array.from({length:501},(_,i)=>at(i*horizon/500));
  const peak=(q:Quantity)=>Math.max(...points.map(f=>Math.abs(f[q])));
  return {points,peak};
}

export function prepareFree(s:Spring) {
  const law=free(s);
  const {points}=sampleTraces(law.at);
  const {omega,amplitude}=law;
  // Keep a fixed metric ruler for ordinary releases. The graph scale
  // follows each physical quantity and is held for the entire replay.
  const scale={
    x:Math.max(.5,amplitude),
    v:Math.max(.5,omega*amplitude),
    a:Math.max(1,omega**2*amplitude)
  };
  return {...law,points,scale};
}
export type Run = ReturnType<typeof prepareFree>;
