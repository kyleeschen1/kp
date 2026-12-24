import {diagram,expression,nodes,radius,routes} from "../night/square-model.ts";
import {links,names,network} from "../night/network-geometry.ts";
import {number} from "../night/dom.ts";
import {LayoutGap} from "../layout-values.ts";

type Point={x:number;y:number};
export type Chart="maps"|"cards";
export type Arrow={id:string;from:string;to:string;title:string;definition:string};
export type Path={name:string;arrows:Arrow[];reason:string};
export type Wire={id:string;tail:Point;tip:Point;weight:number;label?:Point};
export type Frame={
  vertices:{id:string;x:number;y:number;r:number}[];wires:Wire[];
  gap?:string|undefined;status:string
};
export function laws(m:2|3,t:number){
  const {upper,lower,equal,coincide,maps}=routes(m,t);
  const path=(top:boolean):Path=>{
    const via=top?upper:lower;
    const a=top?"B":"C";
    const readings=[t,via.step,via.end];
    return {name:"A → "+a+" → D",reason:readings.map(n=>number(n)).join(" → ")+"   ·   "+expression(via.rule),
      arrows:(top?["f","h"] as const:["g","k"] as const).map((key,j)=>({
        id:key,from:j?a:"A",to:j?"D":a,title:key+"(t) = "+expression(maps[key]),
        definition:`${key} takes ${number(readings[j]!)} to ${number(readings[j+1]!)} on this path.`
      }))};
  };
  return {paths:[path(true),path(false)],equal,coincide,
    verdict:equal?"Both routes give 2t + 2 for every real t. Changing the drawing preserves that equality.":
      coincide?"Both paths end at zero for −1. The slopes differ. Try 0 to see why the diagram fails to commute.":
      "The two routes disagree here. Changing k changed the function, so the diagram no longer commutes."};
}
export function cardPaths():Path[]{
  function path(name:string,ids:string[],reason:string):Path{
    const arrows=ids.map(id=>{
      const link=links.find(([from,to])=>id===from+to);
      if(!link)throw new LayoutGap(id,"Use a declared link.");
      const [from,to]=link;
      return {id,from,to,title:from+" → "+to,definition:id==="CF"?"One move from C to F, available until the direct route closes.":
        from==="G"||to==="G"?"This link opens when the extra stop joins the network. Its label t² names a card.":
        "After "+from+", the reader can visit "+to+". This link survives the rearrangement."};
    });
    if(!arrows.length||arrows.some((a,i)=>i&&a.from!==arrows[i-1]!.to))
      throw new LayoutGap(name,"Use one contiguous path.");
    return {name,arrows,reason};
  }
  return [
    path("Direct",["CF"],"C → F · one move"),
    path("Through G",["CG","GF"],"C → G → F · two moves"),
    path("Cycle",["AB","BC","CD","DA"],"A → B → C → D → A"),
    path("Exit to E",["AB","BE"],"A → B → E · two moves")
  ];
}
export function drawing(which:Chart,p:number,tight=false):Frame{
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("chart","Choose a position in the drawing.");
  if(which==="maps"){
    const {at,edges}=diagram(p*.5);
    return {vertices:nodes.map(id=>({id,r:radius,...at(id)})),
      wires:edges.map(e=>({id:e.key,tail:e.source,tip:e.target,weight:1,label:e.label})),
      status:"Four copies of the real numbers. A leads to B and C. Both routes reach D."};
  }
  const state=network(p,tight);
  const wires:Wire[]=[];
  let gap:string|undefined;
  for(const edge of state.edges){
    const {geometry}=edge;
    if(!geometry)continue;
    if(geometry.kind==="gap"){gap=edge.id;continue;}
    wires.push({id:edge.id,tail:geometry.tail,tip:geometry.tip,weight:edge.weight});
  }
  const status=state.join===0?"Only the direct path to F is open.":state.redirect<1?
    "Both the direct path and the two-step path to F are open.":"Now the route to F goes through G.";
  return {vertices:names.filter(id=>id!=="G"||state.flight>0).map(id=>{
    const point=state.at(id);
    // No links may land until the traveling label has acquired its ring.
    return {id,...point,r:id==="G"?point.r*Math.max(0,3*state.flight-2):point.r};
  }),wires,gap,status};
}
export function progressOn(path:Path,q:number){
  if(!Number.isFinite(q)||q<0||q>1)throw new LayoutGap(path.name,"Select a point on this path.");
  const span=q*path.arrows.length,index=Math.min(Math.floor(span),path.arrows.length-1);
  return {index,arrow:path.arrows[index]!,fraction:span-index};
}
export function tracer(frame:Frame,active:ReturnType<typeof progressOn>){
  // Travel through the common vertex behind its disk. Jumping from the
  // arrow tip to the next tail skips up to a whole diameter on a turn.
  if(!frame.wires.some(w=>w.id===active.arrow.id))return;
  const a=frame.vertices.find(n=>n.id===active.arrow.from)!;
  const b=frame.vertices.find(n=>n.id===active.arrow.to)!;
  return {x:a.x+(b.x-a.x)*active.fraction,y:a.y+(b.y-a.y)*active.fraction};
}
