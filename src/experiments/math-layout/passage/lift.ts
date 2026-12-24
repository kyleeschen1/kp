import {poseInk} from "../course/piece-ink.ts";
import {extent,ink} from "../face/box.ts";
import {smooth,type Crossing} from "./corridor.ts";
import {workingEntries,type workingPlan} from "./working.ts";

// Give each moving group a solid center and a soft edge. The wider, faint
// falloff joins the groups without putting a rectangle behind the equation.
function groupVeil(plan:Plan,frame:Frame){
  const entries=workingEntries(plan,frame);
  const groups=new Map<string,typeof entries>();
  for(const entry of entries){
    const group=groups.get(entry.part)??[];
    group.push(entry);
    groups.set(entry.part,group);
  }
  function mask(group:typeof entries,wide=false){
    const {left,right,top,bottom}=extent(group.map(e=>e.mark));
    const x=em((left+right)/2),y=em((top+bottom+plan.rise-plan.depth)/2);
    const rx=em((right-left)*.7+(wide?1.55:.8)),ry=em((bottom-top)*.7+(wide?1.1:.67));
    const alpha=wide ? .22 : Math.max(...group.map(e=>e.alpha));
    return `radial-gradient(ellipse ${rx} ${ry} at calc(50% + ${x}) calc(50% + ${y}),rgb(0 0 0 / ${alpha}) ${wide?15:48}%,transparent)`;
  }
  return [...Array.from(groups.values(),group=>mask(group)),mask(entries,true)].join(",");
}

type Plan=ReturnType<typeof workingPlan>;
type Frame=ReturnType<Plan["sample"]>;
const em=(n:number)=>n.toFixed(4)+"em";

// The mask and SVG share a center and scale. Leave air between the two
// copies by feathering the ink of each glyph, including a rising follower.
// Geometry is in the proof's units, with no reads from the painted page.
function veil(plan:Plan,frame:Frame){
  return workingEntries(plan,frame).map(({mark,alpha})=>{
    const {left,right,top,bottom}=ink(mark);
    const x=em((left+right)/2),y=em((top+bottom+plan.rise-plan.depth)/2);
    const rx=em(.82+(right-left)/2),ry=em(.68+(bottom-top)/2);
    return `radial-gradient(ellipse ${rx} ${ry} at calc(50% + ${x}) calc(50% + ${y}),rgb(0 0 0 / ${alpha}) 28%,transparent)`;
  }).join(",");
}

export function workingInk(host:HTMLElement,plan:Plan,attention:readonly string[]){
  const paint=poseInk(host,plan,attention,"work/");
  let previous:{position:number;continuous:boolean;frame:Frame}|undefined;
  let masked:Frame|undefined;
  let aligned:Frame|undefined;
  return (position:number,crossing:Crossing,distance:number,overlap:number,fixed=false)=>{
    const feather=crossing==="feather",continuous=feather||crossing==="flow"||crossing==="prose"||crossing==="quiet"||crossing==="lit";
    if(previous?.position!==position||previous.continuous!==continuous){
      previous={position,continuous,frame:plan.sample(position,continuous)};
      host.toggleAttribute("data-continuous",continuous);
      paint(previous.frame);
    }
    if(fixed&&aligned!==previous.frame){
      aligned=previous.frame;
      // Offset the shared SVG and its shadow together. Its viewBox stays
      // intact so picking, inspection and the motion share one coordinate system.
      const bounds=extent(workingEntries(plan,aligned).map(e=>e.mark));
      host.style.setProperty("--edge",em(-bounds.left));
      host.style.setProperty("--middle",em((bounds.left+bounds.right)/2));
      host.style.setProperty("--cover",groupVeil(plan,aligned));
    }
    if(feather||crossing==="lift"){
      if(masked!==previous.frame&&(!feather||overlap>0)){
        masked=previous.frame;
        host.style.setProperty("--veil",feather?groupVeil(plan,masked):veil(plan,masked));
      }
      host.style.setProperty("--elevation",String(feather?overlap:smooth((distance-.3)/3.2)));
    }
  };
}
