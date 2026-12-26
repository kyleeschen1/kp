import {angle,decimal,degreesText,radian} from "../circle/model.ts";
import {sine,xy} from "../circle/paths.ts";
import {smooth} from "../passage/corridor.ts";

export const steps=["angle","radians","coordinates","identity","wave"] as const;
export type Step=typeof steps[number];
export type Leg="x"|"y";
export const radius=106;
export const chart={radius,x:162,length:348};
const targets=[35,radian,45,45,0] as const;
export const opening={step:steps[0],degrees:targets[0],spread:0,legs:0,arc:0};

// A sentence can wrap without changing the pose while it is being read.
// Only the approach to the next heading moves the construction.
export function scene(stops:readonly number[],scroll:number,duration:number,reduced:boolean){
  const i=stops.reduce((at,stop,index)=>scroll>=stop-1?index:at,0);
  const step=steps[i]!;
  const next=stops[i+1];
  const t=next===undefined||reduced?0:smooth(1-(next-scroll)/Math.min(145,(next-stops[i]!)*.48));
  const spread=step==="wave"?1:step==="identity"?t:0;
  const legs=step==="coordinates"?1:step==="identity"?1-t:step==="radians"?t:0;
  const arc=step==="radians"?1-t:step==="angle"?t:0;
  const travel=scroll-stops[4]!;
  const trace=reduced||travel>=duration-1?1:Math.max(0,travel/duration);
  const degrees=step==="wave"?trace*360:targets[i]!*(1-t)+(targets[i+1]??0)*t;
  return {step,degrees,spread,legs,arc};
}

function arc(r:number,d:number){
  const a=angle(d);
  if(d===360)return `M${r} 0A${r} ${r} 0 1 0 -${r} 0A${r} ${r} 0 1 0 ${r} 0`;
  return `M${r} 0A${r} ${r} 0 ${Number(d>180)} 0 ${xy(r*a.x,-r*a.y)}`;
}
export function drawing(state:ReturnType<typeof scene>,leg?:Leg){
  const {degrees,spread,legs,step}=state;
  const a=angle(degrees);
  const x=a.x*radius,y=-a.y*radius;
  const end=chart.x+chart.length*degrees/360;
  const label=angle(degrees/2);
  const visible=leg?1:legs;
  const value=step==="radians"?decimal(a.radians)+" rad":degreesText(degrees);
  const readout=leg||step==="coordinates"||step==="identity"
    ?`${value}\u2003\u2003(${decimal(a.x,2)}, ${decimal(a.y,2)})`
    :step==="wave"?`${value}\u2003\u2003y = ${decimal(a.y,2)}`:value;
  return {
    viewBox:`-155 -150 ${310+spread*402} 300`,readout,
    point:xy(x,y),angle:arc(32,degrees),rim:arc(radius,degrees),
    label:xy(49*label.x-6,-49*label.y-9),
    theta:degrees>=25&&degrees<340?1-spread:0,
    x:`M0 0H${x}`,y:`M${x} 0V${y}`,
    horizontal:leg==="y"?.2:visible,vertical:leg==="x"?.2:visible,
    guide:`M${xy(x,y)}H${end}`,trace:spread?sine(a.radians,chart):"",tip:xy(end,y)
  };
}
