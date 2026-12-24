import { tex,type Notation } from "../cases.ts";
import { drawBox } from "../face/paint.ts";
import { mathML } from "../face/reading.ts";
import { typeset } from "../face/typeset.ts";
import "./notation-view.css";

// Keep a native reading in the document. Visible controls provide the
// keyboard route to each role that is also selectable on the drawing.
export function notationView(host:HTMLElement,n:Notation,display=true){
  const holder=document.createElement("div");
  holder.className="study-math math-scroll";
  const box=typeset(n,{display});
  const {view,paths}=drawBox(holder,box,tex(n));
  view.setAttribute("aria-hidden","true");
  const native=document.createElement("span");
  native.className="math-reader";
  native.innerHTML=mathML(n,display);
  holder.append(native);
  host.append(holder);
  const address=new Map<SVGPathElement,readonly string[]>();
  paths.forEach((path,i)=>{
    const roles=box.marks[i]!.roles;
    if(roles.length){
      address.set(path,roles);
      path.setAttribute("data-concept",roles[0]!);
    }
  });
  function focus(id:string|undefined){
    for(const [path,roles] of address)path.classList.toggle("chosen",!!id&&roles.includes(id));
  }
  function pick(target:EventTarget|null){
    return target instanceof SVGPathElement?address.get(target)?.[0]:undefined;
  }
  return {holder,focus,pick,view,box,paths};
}
