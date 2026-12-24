import { LayoutGap } from "../layout-values.ts";

type MapRule={m:number;b:number};
export const nodes=["A","B","C","D"] as const;
export const arrows=[
  {key:"f",from:"A",to:"B",side:-1},
  {key:"h",from:"B",to:"D",side:-1},
  {key:"g",from:"A",to:"C",side:1},
  {key:"k",from:"C",to:"D",side:1}
] as const;
type Node=typeof nodes[number];
type Pt={x:number;y:number};
export const radius=24;
const f={m:2,b:0},g={m:1,b:1},h={m:1,b:2};
export const expression=({m,b}:MapRule)=>(m===1?"":m)+"t"+(b===0?"":"+"+b);
const after=(a:MapRule,b:MapRule)=>({m:a.m*b.m,b:a.m*b.b+a.b});
const apply=(fn:MapRule,t:number)=>fn.m*t+fn.b;

export function routes(m:2|3,t:number){
  if((m!==2 && m!==3)||!Number.isSafeInteger(t)||Math.abs(t)>1000)
    throw new LayoutGap("square","Choose the given integer examples and one of the two maps k.");
  const k={m,b:0};
  const via=(first:MapRule,second:MapRule)=>{
    const rule=after(second,first),step=apply(first,t);
    return {rule,step,end:apply(second,step)};
  };
  const upper=via(f,h),lower=via(g,k);
  return {maps:{f,g,h,k},upper,lower,
    equal:upper.rule.m===lower.rule.m && upper.rule.b===lower.rule.b,
    coincide:upper.end===lower.end};
}

const square:Record<Node,Pt>={A:{x:128,y:90},B:{x:352,y:90},C:{x:128,y:314},D:{x:352,y:314}};
const diamond:Record<Node,Pt>={A:{x:240,y:40},B:{x:423,y:202},C:{x:57,y:202},D:{x:240,y:364}};
const ease=(t:number)=>t*t*(3-2*t);

export function diagram(p:number){
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("square","Use a position from zero to one.");
  const rotate=ease(Math.min(1,2*p)),open=ease(Math.max(0,2*p-1));
  const at=(node:Node):Pt=>{
    const a=square[node],b=diamond[node];
    return {x:a.x+rotate*(b.x-a.x),y:a.y+rotate*(b.y-a.y)};
  };
  const edges=arrows.map(({key,from,to,side})=>{
    const a=at(from),b=at(to);
    const length=Math.hypot(b.x-a.x,b.y-a.y);
    if(length<=2*radius)throw new LayoutGap(key,"This arrow has no exposed segment.");
    const dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
    const offset=side*(28+(key==="f"?open*40:0));
    return {key,from,to,
      source:{x:a.x+radius*dx,y:a.y+radius*dy},
      target:{x:b.x-radius*dx,y:b.y-radius*dy},
      label:{x:(a.x+b.x)/2-dy*offset,y:(a.y+b.y)/2+dx*offset}};
  });
  return {at,edges,open};
}
