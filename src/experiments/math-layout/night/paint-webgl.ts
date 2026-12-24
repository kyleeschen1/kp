import {BoxGeometry,Mesh,MeshBasicMaterial,Scene,SphereGeometry,WebGLRenderer} from "three";
import {createGraph3DWebGLCamera} from "../../../rendering/graph-webgl-three.ts";
import {acquireKpWebglContextLease} from "../../../rendering/webgl-context-lease-pool.ts";
import {button} from "./dom.ts";
import {cameraAt,graph,points,radius} from "./paint-camera.ts";
import {name,roles,type Pick,type Role,type Sample,type View} from "./paint-sample.ts";
import {thickness} from "../layout-values.ts";

export function openCamera(host:HTMLElement,pick:Pick,lost:()=>void){
  const canvas=document.createElement("canvas");
  canvas.setAttribute("aria-hidden","true");
  const lease=acquireKpWebglContextLease({canvas,contextKind:"webgl2",onContextLost:lost,
    attributes:{alpha:true,antialias:true}});
  if(lease.status!=="acquired")return lease;
  const cleanup:(()=>void)[]=[()=>lease.lease.release()];
  let closed=false;
  function dispose(){
    if(closed)return;
    closed=true;
    host.replaceChildren();
    for(const release of cleanup.reverse())release();
  }
  try{
    const renderer=new WebGLRenderer({canvas,antialias:true,alpha:true,context:lease.lease.context});
    cleanup.push(()=>renderer.dispose());
    renderer.setSize(graph.width*2,graph.height*2,false);
    const scene=new Scene();
    const cameras={
      front:createGraph3DWebGLCamera(graph,cameraAt("front")),
      turn:createGraph3DWebGLCamera(graph,cameraAt("turn")),
      edge:createGraph3DWebGLCamera(graph,cameraAt("edge"))
    };
    const bar=new Mesh(new BoxGeometry(1,thickness,thickness),new MeshBasicMaterial({color:0x809392}));
    cleanup.push(()=>{bar.geometry.dispose();bar.material.dispose();});
    scene.add(bar);
    const sphere=new SphereGeometry(radius,48,32);
    cleanup.push(()=>sphere.dispose());
    host.replaceChildren(canvas);
    const layers=roles.map((role,i)=>{
      const material=new MeshBasicMaterial({color:i?0xb44726:0x0b605b,transparent:true});
      cleanup.push(()=>material.dispose());
      const dot=new Mesh(sphere,material);
      scene.add(dot);
      const label=button(host,"a",()=>pick(role));
      label.dataset["branch"]=role;
      return {label,dot};
    });
    function paint(state:Sample,view:View,choice:Role){
      if(closed)return;
      const {anchors,rule}=points(state,view);
      bar.position.set(rule.x,rule.z,rule.y);
      bar.scale.x=state.rule.width;
      let hidden="";
      for(const [i,{dot,label}] of layers.entries()){
        const a=anchors[i]!;
        dot.position.set(a.world.x,a.world.z,a.world.y);
        dot.visible=a.opacity>0;
        dot.material.opacity=a.opacity;
        label.dataset["occurrence"]=a.occurrence;
        label.hidden=!dot.visible||a.covered;
        label.style.opacity=String(a.opacity);
        label.style.left=a.position.x*100/graph.width+"%";
        label.style.top=a.position.y*100/graph.height+"%";
        label.setAttribute("aria-label",(state.split?name(a.role):"Common a")+" on the camera");
        label.setAttribute("aria-pressed",String(choice===a.role));
        if(dot.visible&&a.covered)hidden=name(a.role)+" is behind the other marker. Select it in either flat view.";
      }
      renderer.render(scene,cameras[view]);
      return hidden;
    }
    return {status:"ready" as const,paint,dispose};
  }catch(error){
    dispose();
    return {status:"error" as const,message:String(error)};
  }
}
