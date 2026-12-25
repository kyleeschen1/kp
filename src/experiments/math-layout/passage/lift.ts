import {orders} from "../course/composition.ts";
import type {Treatment} from "./tuning.ts";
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

// Each retained mark has one DOM owner. Only the active input sites move
// into separate depth planes. The same path returns at the end of the beat.
export function elevationAt(treatment:Treatment,position:number){
  const p=position===1?1:(position*2)%1;
  if(treatment==="behind")return {front:false,lift:0};
  if(treatment==="above")return {front:true,lift:0};
  const lift=smooth((p-.15)/.2)*(1-smooth((p-.65)/.2));
  return {front:lift>0,lift};
}

function depthPlanes(host:HTMLElement,plan:Plan){
  const base=host.querySelector("svg")!;
  const marks=Array.from(base.querySelectorAll<SVGPathElement>("[data-part]"));
  const groups=orders.fg.sites.map(s=>new Set([s.call,s.body]));
  const layers=[...groups.map(()=>document.createElement("div")),document.createElement("div")].map((layer,i)=>{
    const view=base.cloneNode(false);
    if(!(view instanceof SVGSVGElement))throw new Error("Expected an SVG equation surface");
    layer.className="flight";
    layer.dataset["group"]=i===groups.length?"whole":String(i);
    layer.append(view);
    return {layer,view,parts:groups[i]};
  });
  let active:Treatment|undefined;
  let previous:Frame|undefined;
  return (frame:Frame,treatment:Treatment|undefined,position:number)=>{
    const state=treatment?elevationAt(treatment,position):undefined;
    const mode=state?.front?treatment:undefined;
    if(mode===active&&(!mode||frame===previous))return;
    previous=frame;
    if(mode!==active){
      for(const mark of marks){
        const owner=mode==="selective"?layers.find(l=>l.parts?.has(mark.dataset["part"]!)):
          mode?layers.at(-1):undefined;
        const dest=owner?.view??base;
        if(mark.parentNode!==dest)dest.append(mark);
      }
      for(const {layer,parts} of layers){
        if(mode&&!!parts===(mode==="selective"))host.append(layer);
        else layer.remove();
      }
      active=mode;
    }
    host.toggleAttribute("data-raised",!!mode);
    if(!state||!mode)return;
    const moving=mode==="selective"?frame.filter(p=>groups.some(g=>g.has(p.part))):frame;
    // A shared shadow sits below both raised groups. One input must
    // never cover its sibling with a second shadow while they separate.
    host.style.setProperty("--height-fraction",String(mode==="above"?1:state.lift));
    host.style.setProperty("--cast-mask",groupVeil(plan,moving));
    for(const {layer,parts} of layers){
      if(!!parts!==(mode==="selective"))continue;
      const poses=parts?frame.filter(p=>parts.has(p.part)):frame;
      const entries=workingEntries(plan,poses);
      layer.hidden=!entries.length;
      if(!entries.length)continue;
      const {left,right,top,bottom}=extent(entries.map(e=>e.mark));
      layer.style.setProperty("--pivot-x",em((left+right)/2));
      layer.style.setProperty("--pivot-y",em((top+bottom+plan.rise-plan.depth)/2));
      layer.toggleAttribute("data-level",state.lift===1||state.lift===0);
      layer.style.setProperty("--flight",String(state.lift));
    }
  };
}

export function workingInk(host:HTMLElement,plan:Plan,attention:readonly string[]){
  const paint=poseInk(host,plan,attention,"work/");
  const project=depthPlanes(host,plan);
  let previous:{position:number;continuous:boolean;frame:Frame}|undefined;
  let masked:Frame|undefined;
  let aligned:Frame|undefined;
  return (position:number,crossing:Crossing,distance:number,overlap:number,fixed=false,treatment?:Treatment)=>{
    const feather=crossing==="feather",continuous=feather||crossing==="flow"||crossing==="prose"||crossing==="quiet"||crossing==="lit";
    if(previous?.position!==position||previous.continuous!==continuous){
      previous={position,continuous,frame:plan.sample(position,continuous)};
      host.toggleAttribute("data-continuous",continuous);
      paint(previous.frame);
    }
    project(previous.frame,treatment,position);
    if(fixed&&aligned!==previous.frame){
      aligned=previous.frame;
      // Offset the shared SVG and its shadow together. Its viewBox stays
      // intact so picking, inspection and the motion share one coordinate system.
      const bounds=extent(workingEntries(plan,aligned).map(e=>e.mark));
      host.style.setProperty("--edge",em(-bounds.left));
      host.style.setProperty("--middle",em((bounds.left+bounds.right)/2));
      if(!treatment)host.style.setProperty("--cover",groupVeil(plan,aligned));
    }
    if(feather||crossing==="lift"){
      if(masked!==previous.frame&&(!feather||overlap>0)){
        masked=previous.frame;
        host.style.setProperty("--veil",feather?groupVeil(plan,masked):veil(plan,masked));
      }
      host.style.setProperty("--elevation",String(feather?overlap:smooth((distance-.3)/3.2)));
    }
    return previous.frame;
  };
}
