import { LayoutGap } from "../layout-values.ts";

export const signals=[
  {id:"A",values:[1,0,-1,0]},
  {id:"B",values:[0,1,0,-1]},
  {id:"C",values:[1,1,1,1]}
] as const;
export type Signal=typeof signals[number];
export const bins=[0,1,2,3] as const;
export type Complex={re:number;im:number};
const zero={re:0,im:0};
// The only roots needed for this transform are exact quarter turns.
// Reserve trigonometric evaluation for the unit arrow between samples.
const clockwise=[{re:1,im:0},{re:0,im:-1},{re:-1,im:0},{re:0,im:1}];
const add=(a:Complex,b:Complex)=>({re:a.re+b.re,im:a.im+b.im});
const scale=(z:Complex,s:number)=>({re:z.re*s||0,im:z.im*s||0});
const norm=(z:Complex)=>Math.hypot(z.re,z.im);
export function coefficient(signal:Signal,k:number){
  if(!Number.isInteger(k)||k<0||k>3)throw new LayoutGap("k","Use one of the four bins from 0 to 3.");
  let sum=zero;
  const steps=signal.values.map((value,n)=>{
    const unit=clockwise[k*n%4]!,term=scale(unit,value),before=sum;
    sum=add(sum,term);
    return {n,value,unit,term,before,after:sum,id:signal.id+"."+k+"."+n};
  });
  const magnitude=norm(sum);
  return {signal,k,steps,sum,magnitude,phase:magnitude?Math.atan2(sum.im,sum.re):null,
    radius:Math.max(2,...steps.map(s=>norm(s.after)))};
}
export type Bin=ReturnType<typeof coefficient>;
const ease=(t:number)=>{
  const s=Math.max(0,Math.min(1,t));
  return s*s*(3-2*s);
};
export function sampleBin(bin:Bin,p:number){
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("DFT","Use a position from zero to one.");
  const beat=p*4,n=Math.max(0,Math.ceil(beat)-1),local=beat-n;
  const step=bin.steps[n]!;
  const previous=bin.steps[Math.max(0,n-1)]!;
  const turn=ease(local/.4),angle=-Math.PI/2*bin.k*(n===0?0:n-1+turn);
  const unit=turn===1||n===0?step.unit:turn===0?previous.unit:{re:Math.cos(angle),im:Math.sin(angle)};
  // Retire the preceding weighted vector before displaying the next sign.
  const weighted=local<.4?scale(previous.term,n===0?0:1-turn):scale(step.term,ease((local-.4)/.25));
  const added=ease((local-.65)/.35);
  const sum=add(step.before,scale(step.term,added));
  return {n,step,unit,weighted,sum,completed:Math.floor(beat),turning:local<.4,adding:local>=.65};
}
