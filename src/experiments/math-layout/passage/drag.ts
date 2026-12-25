import {createInspectionEdgeScroll} from "../../../reader/runtime/inspection-edge-scroll.ts";
import {atHeight,heightOf} from "./travel.ts";
import type {Geometry} from "./geometry.ts";
import type {Position} from "./position.ts";

export function grip(root:HTMLElement,rail:HTMLElement,g:()=>Geometry,current:()=>Position,
  seek:(at:Position)=>void,step:(key:string,fine:boolean)=>void,gain:()=>number){
  const handle=document.createElement("div");
  handle.tabIndex=0;
  handle.setAttribute("role","slider");
  handle.setAttribute("aria-label","Inspect the two substitutions");
  handle.setAttribute("aria-orientation","vertical");
  handle.setAttribute("aria-valuemin","0");
  handle.setAttribute("aria-valuemax","100");
  handle.dataset["derivationHandle"]="";
  handle.append(document.createElement("span"));
  root.append(handle);
  let drag:{pointer:number;origin:number;client:number;start:number;gain:number}|undefined;
  const abort=new AbortController();
  const edge=createInspectionEdgeScroll({
    signal:abort.signal,
    bounds:()=>({top:g().spans[0]!.start,bottom:g().spans.at(-1)!.end}),
    sample:client=>{
      if(drag)seek(atHeight(g(),drag.start+(window.scrollY+client-drag.origin)*drag.gain,6));
    }
  });
  function move(client:number){
    // Seeking on the pinned stage scrolls the page itself. Including that
    // scroll in the next pointer delta would feed it back into the drag.
    if(drag&&g().spans[0]?.fixed)seek(atHeight(g(),drag.start+(client-drag.client)*drag.gain));
    else edge.update(client);
  }
  function start(event:PointerEvent){
    if(!event.isPrimary||event.button!==0||drag)return;
    event.preventDefault();
    const origin=window.scrollY+event.clientY;
    drag={pointer:event.pointerId,client:event.clientY,origin,gain:gain(),start:event.currentTarget===rail&&!g().spans[0]?.fixed?.enclosed?origin:heightOf(g(),current())};
    root.dataset["derivationDragging"]="true";
    handle.focus({preventScroll:true});
    handle.setPointerCapture(drag.pointer);
    move(event.clientY);
  }
  function cancel(){
    edge.stop();
    const d=drag;drag=undefined;
    delete root.dataset["derivationDragging"];
    if(d&&handle.hasPointerCapture(d.pointer))handle.releasePointerCapture(d.pointer);
  }
  handle.addEventListener("pointerdown",start);
  rail.addEventListener("pointerdown",start);
  handle.addEventListener("pointermove",e=>{
    if(drag?.pointer===e.pointerId)move(e.clientY);
  });
  for(const event of ["pointercancel","lostpointercapture","pointerup"] as const)
    handle.addEventListener(event,e=>{if(drag?.pointer===e.pointerId)cancel();});
  window.addEventListener("blur",cancel,{signal:abort.signal});
  handle.addEventListener("keydown",event=>{
    if(!["ArrowDown","ArrowUp","ArrowLeft","ArrowRight","PageUp","PageDown","Home","End"," ","Escape"].includes(event.key))return;
    event.preventDefault();
    cancel();
    step(event.key,event.shiftKey);
  });
  return {handle,cancel,active:()=>Boolean(drag),dispose(){cancel();abort.abort();handle.remove();rail.removeEventListener("pointerdown",start);}};
}
