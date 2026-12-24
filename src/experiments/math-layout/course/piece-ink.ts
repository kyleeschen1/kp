import { face } from "../face/math-face.ts";
import { paintMark } from "../face/paint.ts";
import { svg } from "../night/dom.ts";
import type { pieceTracks } from "./piece-tracks.ts";

type Plan=ReturnType<typeof pieceTracks>;
type InkNode=SVGPathElement|SVGUseElement;
type Material=NonNullable<ReturnType<Plan["material"]["get"]>>;
type Pose=ReturnType<Plan["sample"]>[number];
type Slot={path:InkNode;k:number;ky:number;seen:number;shown?:boolean;transform:string;opacity:string};

function transform(m:Pose,k:number,ky:number){
  return `translate(${m.x} ${m.y}) scale(${k*m.sx} ${ky*m.sy})`;
}
// A point in a shared frame is the key. Never equate independently
// generated poses by rounding their floating point positions.
export function glyphStrings(){
  const strings=new Map<Pose,string>();
  return (pose:Pose)=>{
    let result=strings.get(pose);
    if(!result){result=transform(pose,1/face.units,-1/face.units);strings.set(pose,result);}
    return result;
  };
}

// Each entry has its own namespace. Geometry comes from the settled
// endpoints. Neither a repeated seek nor a change to another cell should
// touch this surface if the pose is already current.
export function retainedInk(ink:HTMLElement,plan:Plan,attention:readonly string[],prefix=""){
  const paint=poseInk(ink,plan,attention,prefix);
  let previous:number|undefined;
  return (p:number)=>{
    if(p===previous)return;
    paint(plan.sample(p));
    previous=p;
  };
}

// A single published frame can drive several SVGs. Each keeps its own
// visibility and transform history because a view can pause independently.
export function poseInk(ink:HTMLElement,plan:Plan,attention:readonly string[],prefix:string){
  const {width,rise,depth}=plan;
  const surface=svg(ink,"svg",{viewBox:`${-width/2} ${-rise} ${width} ${rise+depth}`,"aria-hidden":"true"});
  surface.style.width=width+"em";
  const paint=bindPoses(plan.material,(key,{part,mark})=>{
    const path=paintMark(surface,mark.kind==="glyph"?mark:{...mark,width:1});
    // The still-image helper places ink at its source. Discard that
    // placement before the clock takes over, including on its first frame.
    path.removeAttribute("transform");
    path.setAttribute("data-address",prefix+key);
    path.setAttribute("data-part",part);
    if(attention.includes(part))path.setAttribute("color","var(--accent)");
    return path;
  });
  // Frame subscribers can also receive a numeric time. This adapter
  // exposes only the pose list, keeping the batch formatter internal.
  return (poses:ReturnType<Plan["sample"]>)=>paint(poses);
}

// The comparison of paths and references uses the same unchanged-pose
// check and visibility lifecycle for every placement strategy.
export function bindPoses(material:ReadonlyMap<string,Material>,create:(key:string,item:Material)=>InkNode){
  const paths=new Map<string,Slot>([...material].map(([key,item])=>{
    const path=create(key,item),{mark}=item;
    const k=mark.kind==="glyph"?1/face.units:1;
    return [key,{path,k,ky:mark.kind==="glyph"?-k:k,seen:0,transform:"",opacity:""}];
  }));
  let frame=0;
  return (poses:ReturnType<Plan["sample"]>,reuse?:ReturnType<typeof glyphStrings>)=>{
    frame++;
    for(const m of poses){
      if(!m.opacity)continue;
      const slot=paths.get(m.key)!;
      const {path,k,ky}=slot;
      slot.seen=frame;
      if(!slot.shown){path.setAttribute("visibility","visible");slot.shown=true;}
      const text=reuse&&ky<0?reuse(m):transform(m,k,ky);
      if(slot.transform!==text){path.setAttribute("transform",text);slot.transform=text;}
      const opacity=String(m.opacity);
      if(slot.opacity!==opacity){path.setAttribute("opacity",opacity);slot.opacity=opacity;}
    }
    for(const slot of paths.values())if(slot.seen!==frame&&slot.shown!==false){
      slot.path.setAttribute("visibility","hidden");
      slot.path.removeAttribute("transform");slot.path.removeAttribute("opacity");
      slot.transform="";slot.opacity="";slot.shown=false;
    }
  };
}
