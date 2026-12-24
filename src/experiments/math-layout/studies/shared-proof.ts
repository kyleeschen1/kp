import {orders,type Order} from "../course/composition.ts";
import {pieceTracks} from "../course/piece-tracks.ts";
import {workingPlan} from "../passage/working.ts";
import {LayoutGap} from "../layout-values.ts";
import {ink} from "../face/box.ts";

export type Plan=ReturnType<typeof pieceTracks>;
export type Poses=ReturnType<Plan["sample"]>;

export function prepareOrder(order:Order){
  const {proof,sites}=orders[order];
  const plan=order==="fg"?workingPlan():pieceTracks(proof);
  // Leave room above the reading line for the airborne copy.
  return {order,proof,sites,plan:{...plan,rise:Math.max(2.48,plan.rise)}};
}
export type Reading=ReturnType<typeof prepareOrder>;
export function pinStep(reading:Reading,p:number){
  if(!(p>=0&&p<=1))throw new LayoutGap("pin","Choose a position in the reading.");
  const i=Math.floor(p*(reading.proof.steps.length-1));
  return {order:reading.order,index:i,step:reading.proof.steps[i]!,box:reading.plan.states[i]!.box};
}

export function trackInput({plan,sites}:Reading,poses:Poses,which:0|1){
  // The same bound input may become two arguments of f or two uses inside
  // one polynomial. During that second handoff both forms can be visible.
  const chosen=sites[which]??sites[0]!;
  const centers=(name:string)=>poses.flatMap(m=>{
    if(m.part!==name||!m.opacity||!m.sx)return [];
    const mark=plan.material.get(m.key)?.mark;
    if(!mark||mark.kind!=="glyph"||mark.symbol!=="x")return [];
    const g=mark.glyph;
    return [{key:m.key,x:m.x+m.sx*(g.left+g.right)/2,y:m.y+m.sy*(g.depth-g.rise)/2,weight:m.sx*m.opacity}];
  });
  const prior=centers(chosen.call)[0];
  const next=centers(chosen.body)[sites.length===1?which:0];
  const original=centers(sites[0]!.call)[0];
  if(next&&prior){
    const t=next.weight/(next.weight+prior.weight);
    return {key:t>=.5?next.key:prior.key,x:prior.x*(1-t)+next.x*t,y:prior.y*(1-t)+next.y*t};
  }
  const target=next??prior??original;
  if(!target)throw new LayoutGap("x","Bind the lens to a visible use of the inner argument.");
  return {key:target.key,x:target.x,y:target.y};
}

type Sink=(poses:Poses,p:number)=>void;
export function lensWindow(reading:Reading,poses:Poses,which:0|1,width:number){
  const target=trackInput(reading,poses,which);
  const height=width*.51;
  const x=target.x-width/2,y=target.y-height/2;
  // A sliced plus can look exactly like a minus. Crop only between
  // complete marks, even on a phone and halfway through a change.
  const inside=new Set<string>();
  for(const m of poses){
    if(!m.opacity)continue;
    const mark=reading.plan.material.get(m.key)!.mark;
    if(mark.kind!=="glyph"||m.sx!==m.sy)throw new LayoutGap(m.key,"Bind a uniformly scaled argument glyph.");
    const b=ink({...mark,x:m.x,y:m.y,size:m.sy});
    if(b.left>=x&&b.top>=y&&b.bottom<=y+height&&b.right<=x+width)inside.add(m.key);
  }
  if(!inside.has(target.key))throw new LayoutGap(target.key,"Leave the entire selected input in the lens.");
  return {target,inside,viewBox:[x,y,width,height].join(" ")};
}

export function shareStep(plan:Plan,receivers:readonly Sink[]){
  let position:number|undefined;
  let current:Poses|undefined;
  let count=0;
  function seek(p:number){
    if(p===position&&current)return current;
    const poses=plan.sample(p);
    count++;
    for(const view of receivers)view(poses,p);
    current=poses;position=p;
    return poses;
  }
  return {seek,samples:()=>count,position:()=>position,frame:()=>current};
}
