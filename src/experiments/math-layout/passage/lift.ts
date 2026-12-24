import {poseInk} from "../course/piece-ink.ts";
import {ink} from "../face/box.ts";
import {smooth,type Crossing} from "./corridor.ts";
import {workingEntries,type workingPlan} from "./working.ts";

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
  return (position:number,crossing:Crossing,distance:number)=>{
    const continuous=crossing==="flow";
    if(previous?.position!==position||previous.continuous!==continuous){
      previous={position,continuous,frame:plan.sample(position,continuous)};
      host.toggleAttribute("data-continuous",continuous);
      paint(previous.frame);
    }
    if(crossing==="lift"){
      if(masked!==previous.frame){
        masked=previous.frame;
        host.style.setProperty("--veil",veil(plan,masked));
      }
      host.style.setProperty("--elevation",String(smooth((distance-.3)/3.2)));
    }
  };
}
