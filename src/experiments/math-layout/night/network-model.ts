import {layout,LayoutGap,type Box} from "../layout.ts";

type Point={x:number;y:number};
type Disk=Point&{r:number};
const stop=(x:number,y:number,r=32)=>({x,y,r});
const layered={
  A:stop(84,111),B:stop(260,111),C:stop(260,270),D:stop(84,270),
  E:stop(483,111),F:stop(483,270)
};
const ring:typeof layered={
  A:stop(62,217),B:stop(214,93),C:stop(354,217),D:stop(214,341),
  E:stop(399,44),F:stop(501,217)
};
export const links=[
  ["A","B"],["B","C"],["C","D"],["D","A"],["B","E"],["C","F"],["C","G"],["G","F"]
] as const;
export const names=["A","B","C","D","E","F","G"] as const;
type Key=typeof names[number];
export const origin={x:155,y:436};
export const source=layout({base:{glyph:"t",occurrence:"rule.base"},sup:{glyph:"2",occurrence:"rule.power"}},
  "text","rule.expression");
export function project(box:Box){
  return {...box,marks:box.marks.map(m=>({...m,id:"stop.G."+m.id}))};
}
export const label=project(source);
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const ease=(t:number)=>{
  const u=Math.min(1,Math.max(0,t));
  return u*u*(3-2*u);
};

export function connect(a:Disk,b:Disk){
  const d=Math.hypot(b.x-a.x,b.y-a.y);
  if(![a.x,a.y,b.x,b.y,d,a.r,b.r].every(Number.isFinite)||a.r<=0||b.r<=0)
    throw new LayoutGap("network.disk","A connector needs finite circles with positive radii.");
  const exposed=d-a.r-b.r;
  // Decide before normalization. Coincident centers have no direction.
  if(exposed<16)return {kind:"gap" as const,reason:"insufficient-clearance" as const,exposed};
  const dx=(b.x-a.x)/d,dy=(b.y-a.y)/d;
  const tail={x:a.x+dx*a.r,y:a.y+dy*a.r};
  const tip={x:b.x-dx*b.r,y:b.y-dy*b.r};
  return {kind:"arrow" as const,tail,tip,exposed};
}

export function network(p:number,close=false){
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("network","Choose a position between zero and one.");
  const beat=4*p;
  const u=ease(beat),flight=ease(beat-1),join=ease(beat-2),redirect=ease(beat-3);
  function at(key:Key):Disk{
    if(key==="G")return stop(mix(origin.x,416,flight),mix(origin.y,398,flight)-58*redirect,36);
    const a=layered[key],b=ring[key];
    const node=stop(mix(a.x,b.x,u),mix(a.y,b.y,u));
    if(key==="E"&&close){
      const start=at("B");
      const d=Math.hypot(node.x-start.x,node.y-start.y);
      return stop(start.x+68*(node.x-start.x)/d,start.y+68*(node.y-start.y)/d);
    }
    return node;
  }
  const edges=links.map(([from,to])=>{
    const weight=from==="G"||to==="G"?join:from==="C"&&to==="F"?1-redirect:1;
    return {id:from+to,from,to,weight,geometry:weight===0?undefined:connect(at(from),at(to))};
  });
  return {at,edges,flight,join,redirect,beat};
}
