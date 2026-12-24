import type {slotPlan} from "../slot-motion.ts";
import {thickness} from "../layout-values.ts";
import {glyphFamily,slotInk} from "../slot-player.ts";
import {name,roles,type Pick,type Role,type Sample} from "./paint-sample.ts";
import {button} from "./dom.ts";

const em=(n:number)=>n+"em";
type Plan=ReturnType<typeof slotPlan>;

function htmlInk(host:HTMLElement,plan:Plan){
  const marks=plan.tracks.map(({m,role})=>{
    const item=document.createElement("span");
    item.setAttribute("aria-hidden","true");
    item.dataset["instance"]=m.id;
    item.dataset["role"]=role;
    if(m.kind==="rule"){
      item.className="html-rule";
      item.style.width=em(m.width);
      item.style.height=em(thickness);
      item.style.top=em(-thickness/2);
    }else{
      item.className="html-glyph";
      item.style.fontFamily=glyphFamily(m.face);
      if(m.face==="Math-Italic")item.style.fontStyle="italic";
      // A zero-width strut taller than these two faces gives us an
      // alphabetic baseline at exactly 2em, without measuring the DOM.
      item.append(document.createElement("i"),m.char);
    }
    host.append(item);
    return item;
  });
  let last:Sample["poses"]|undefined;
  return (poses:Sample["poses"])=>{
    poses.forEach(({x,y,opacity,stretch},i)=>{
      const size=plan.tracks[i]!.m.size;
      const node=marks[i]!,prior=last?.[i];
      if(!prior||prior.x!==x||prior.y!==y||prior.stretch!==stretch)
        node.style.transform=`translate(${em(x)},${em(y)}) scale(${size*stretch},${size})`;
      if(opacity!==prior?.opacity)node.style.opacity=String(opacity);
    });
    last=poses;
  };
}

export function flat(host:HTMLElement,kind:"svg"|"html",plan:Plan,pick:Pick){
  const frame=document.createElement("div");
  frame.className="paint-plane "+kind;
  frame.style.width=em(plan.box.width);
  frame.style.height=em(plan.box.rise+plan.box.depth);
  const baseline=document.createElement("div");
  baseline.className="paint-baseline";
  baseline.style.top=em(plan.box.rise);
  frame.append(baseline);
  host.append(frame);
  const ink=kind==="svg"?slotInk(plan):undefined;
  if(ink)frame.append(ink.svg);
  const paint=ink?.paint??htmlInk(baseline,plan);
  const buttons=roles.map(role=>{
    const b=button(baseline,"",()=>pick(role));
    b.className="paint-hit";
    b.dataset["branch"]=role;
    return b;
  });
  return (state:Sample,selection:Role)=>{
    paint(state.poses);
    state.anchors.forEach((a,i)=>{
      const b=buttons[i]!;
      b.hidden=a.opacity===0;
      b.dataset["occurrence"]=a.occurrence;
      b.setAttribute("aria-label",(state.split?name(a.role):"Common a")+" in "+kind.toUpperCase());
      b.setAttribute("aria-pressed",String(selection===a.role));
      b.style.transform=`translate(${em(a.x)},${em(a.y)}) translate(-50%,-50%)`;
    });
  };
}
