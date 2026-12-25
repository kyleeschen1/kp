import {acquireKpWebglContextLease,type KpWebglContextLease} from "../../../rendering/webgl-context-lease-pool.ts";
import {orders} from "../course/composition.ts";
import {extent} from "../face/box.ts";
import {workingEntries,type workingPlan} from "./working.ts";

type Plan=ReturnType<typeof workingPlan>;
type Frame=ReturnType<Plan["sample"]>;

// This optional view belongs to the article's retained stage. No rail,
// equation state or individual occurrence owns a canvas or a playhead.
export function inputTracking(host:HTMLElement,plan:Plan){
  let canvas:HTMLCanvasElement|undefined;
  const height=plan.rise+plan.depth+2*plan.excursion;
  const widthPx=Math.ceil(plan.width*80),heightPx=Math.ceil(height*80);
  const dx=widthPx/plan.width,dy=heightPx/height;
  let lease:KpWebglContextLease|undefined;
  let enabled=false;
  let last:Frame|undefined,ink="";
  const status=()=>document.querySelector<HTMLOutputElement>("#tracking-status")!;
  function release(){
    lease?.release();
    lease=undefined;
    canvas?.remove();
    canvas=undefined;
    last=undefined;
  }
  function acquire(surface:HTMLCanvasElement){
    const result=acquireKpWebglContextLease({canvas:surface,contextKind:"webgl2",
      attributes:{alpha:true,depth:false,antialias:false},
      onContextLost(){
        lease=undefined;
        surface.hidden=true;
        status().value="Input tracking paused. Waiting for WebGL to return.";
      }});
    if(result.status!=="acquired"){
      status().value=result.status==="capacity"?"All WebGL slots are busy.":"WebGL 2 is unavailable.";
      return;
    }
    lease=result.lease;
    if(!surface.isConnected)host.append(surface);
    surface.hidden=false;
    status().value="";
  }
  function paint(frame:Frame,color:string){
    if(!lease)return;
    const gl=lease.context;
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.SCISSOR_TEST);
    // Underline each input's actual ink, including the traveling copy.
    // The SVG and this view use the same em origin, even after reflow.
    const entries=workingEntries(plan,frame);
    const channel=(i:number)=>parseInt(color.slice(i,i+2),16)/255;
    for(const site of orders.fg.sites){
      const group=entries.filter(e=>e.part===site.call||e.part===site.body);
      if(!group.length)continue;
      const {left,right,bottom}=extent(group.map(e=>e.mark));
      const alpha=.84*Math.max(...group.map(e=>e.alpha));
      gl.scissor(Math.round((left+plan.width/2)*dx),Math.round((plan.depth+plan.excursion-bottom-.15)*dy),
        Math.round((right-left)*dx),Math.ceil(.05*dy));
      gl.clearColor(channel(1)*alpha,channel(3)*alpha,channel(5)*alpha,alpha);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.disable(gl.SCISSOR_TEST);
  }
  function mount(){
    const surface=document.createElement("canvas");
    surface.setAttribute("aria-hidden","true");
    surface.width=widthPx;
    surface.height=heightPx;
    canvas=surface;
    surface.addEventListener("webglcontextrestored",()=>{
      if(canvas!==surface||!enabled||!last)return;
      acquire(surface);
      paint(last,ink);
    });
    acquire(surface);
  }
  window.addEventListener("pagehide",event=>{
    if(!event.persisted){enabled=false;release();}
  });
  return (frame:Frame,color:string,show:boolean)=>{
    if(show!==enabled){
      enabled=show;
      if(!enabled){release();status().value="";return;}
      mount();
    }
    if(!enabled||last===frame&&ink===color)return;
    last=frame;
    ink=color;
    paint(frame,color);
  };
}
