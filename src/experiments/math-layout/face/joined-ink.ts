import { LayoutGap } from "../layout-values.ts";
import { svg } from "../night/dom.ts";
import { face } from "./math-face.ts";
import { outline } from "./outlines.ts";
import type { Piece } from "./box.ts";

// The extracted face uses absolute outline commands. Move the subpaths
// into a common, upward-positive coordinate frame so shared connectors
// have one coverage sample at their antialiased edges.
export function placed(m:Piece){
  const x=m.x*face.units,y=-m.y*face.units;
  if(m.kind==="rule"){
    const half=m.height*m.size*face.units/2;
    return `M${x} ${y-half}H${x+m.width*m.size*face.units}V${y+half}H${x}Z`;
  }
  const data=outline(m.glyph.id,m.id);
  if(/[^MLCHVZ\d. -]/.test(data))
    throw new LayoutGap(m.id,"Use absolute outline commands for shared connectors.");
  return data.replace(/([MLCHV])([^MLCHVZ]*)/g,(_whole,op:string,values:string)=>{
    const coords=values.match(/-?\d+(?:\.\d+)?/g);
    if(!coords)throw new LayoutGap(m.id,"Missing absolute outline coordinates.");
    return op+coords.map((v,i)=>{
      const horizontal=op==="H"||op!=="V"&&i%2===0;
      return Number((Number(v)*m.size+(horizontal?x:y)).toFixed(6));
    }).join(" ");
  });
}

export function joinedInk(view:SVGSVGElement,marks:Piece[],paths:SVGPathElement[]){
  const sets=new Map<string,Map<number,string>>();
  marks.forEach((m,i)=>{
    if(!m.assembly)return;
    let entries=sets.get(m.assembly);
    if(!entries){entries=new Map();sets.set(m.assembly,entries);}
    entries.set(i,placed(m));
    paths[i]!.setAttribute("fill","none");
  });
  const groups=[...sets].map(([id,pieces])=>{
    const path=svg(view,"path",{"data-join":id,fill:"currentColor","pointer-events":"none",
      transform:`scale(${1/face.units} ${-1/face.units})`});
    return {path,pieces};
  });
  // Each member still has its own hit target. When one owns its selected
  // ink, remove that member from the shared outline until it rejoins.
  let last=-1;
  function select(index:number){
    for(const {path,pieces} of groups){
      if(last!==-1&&!pieces.has(index)&&!pieces.has(last))continue;
      if(pieces.has(last))paths[last]!.setAttribute("fill","none");
      if(pieces.has(index))paths[index]!.setAttribute("fill","currentColor");
      path.setAttribute("d",[...pieces].filter(([i])=>i!==index).map(([,d])=>d).join(""));
    }
    last=index;
  }
  select(-1);
  return select;
}
