import {button} from "./dom.ts";
import {cameras,type Sample,type Pick,type Role,type View} from "./paint-sample.ts";
import type {openCamera} from "./paint-webgl.ts";

type Renderer=Extract<ReturnType<typeof openCamera>,{status:"ready"}>;
export function cameraControls(panel:HTMLElement,pick:Pick,latest:()=>[Sample,Role]){
  const controls=panel.querySelector<HTMLElement>(".controls")!;
  const note=panel.querySelector<HTMLElement>(".camera-note")!;
  const host=panel.querySelector<HTMLElement>(".world")!;
  const legend=panel.querySelector<HTMLElement>(".legend")!;
  let epoch=0,enabled=false,view:View="front",active:Renderer|undefined;
  const open=button(controls,"Open camera",()=>enabled?close():start());
  const buttons=(["front","turn","edge"] as const).map(key=>{
    const b=button(controls,cameras[key].title,()=>{view=key;paint(...latest());});
    b.hidden=true;
    return {b,key};
  });
  function close(reason="closed",message="Only the two flat views are active."){
    epoch++;
    enabled=false;
    active?.dispose();
    active=undefined;
    host.hidden=legend.hidden=true;
    open.textContent="Open camera";
    open.setAttribute("aria-expanded","false");
    for(const {b} of buttons)b.hidden=true;
    note.textContent=message;
    panel.dataset["camera"]=reason;
  }
  function paint(state:Sample,choice:Role){
    if(!active)return;
    for(const {b,key} of buttons)b.setAttribute("aria-pressed",String(view===key));
    try{
      const msg=active.paint(state,view,choice)||"The HTML labels stay upright as the camera turns.";
      if(note.textContent!==msg)note.textContent=msg;
    }catch(error){
      close("error","WebGL drawing stopped. "+String(error));
    }
  }
  async function start(){
    const generation=++epoch;
    enabled=true;
    open.textContent="Close camera";
    open.setAttribute("aria-expanded","true");
    panel.dataset["camera"]="loading";
    note.textContent="Opening a WebGL 2 view of the factor centers.";
    try{
      const {openCamera}=await import("./paint-webgl.ts");
      if(epoch!==generation)return;
      const result=openCamera(host,pick,()=>close("lost","WebGL context lost. Reopen to try again."));
      if(result.status!=="ready"){
        close(result.status,result.status==="capacity"?"Both WebGL contexts are in use.":
          result.status==="unavailable"?"WebGL 2 is unavailable in this browser.":result.message);
        return;
      }
      active=result;
      panel.dataset["camera"]="ready";
      host.hidden=legend.hidden=false;
      for(const {b} of buttons)b.hidden=false;
      paint(...latest());
    }catch(error){
      if(epoch===generation)close("error","WebGL setup failed. "+String(error));
    }
  }
  close("closed","This optional WebGL 2 view projects the fraction bar and the two factor centers.");
  const hidePage=()=>{if(enabled)close("hidden","Camera released while this page was hidden.");};
  const hide=()=>{if(document.hidden)hidePage();};
  document.addEventListener("visibilitychange",hide);
  window.addEventListener("pagehide",hidePage);
  return {paint,dispose(){
    document.removeEventListener("visibilitychange",hide);
    window.removeEventListener("pagehide",hidePage);
    close();
  }};
}
