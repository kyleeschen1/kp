import {svg} from "../night/dom.ts";
import {origin} from "../night/network-geometry.ts";
import {paintMark} from "../face/paint.ts";
import {typeset} from "../face/typeset.ts";
import {drawing,progressOn,tracer,type Chart,type Path} from "./diagram-model.ts";

function label(node:SVGGElement,copy:boolean){
  const box=typeset({base:{glyph:"t",occurrence:"rule.base"},sup:{glyph:"2",occurrence:"rule.power"}},{display:false});
  const marks=svg(node,"g",{transform:`translate(${-16*box.width} 9) scale(32)`});
  for(const m of box.marks){
    const path=paintMark(marks,m);
    if(copy)path.dataset["from"]=m.occurrence;
  }
}
export function chart(host:HTMLElement,which:Chart,paths:Path[],choose:(id:string)=>void){
  host.replaceChildren();
  const maps=which==="maps";
  const graph=svg(host,"svg",{viewBox:maps?"0 0 480 404":"0 0 550 489",role:"img"});
  const keys=[...new Set(paths.flatMap(path=>path.arrows.map(a=>a.id)))];
  const edges=keys.map(id=>{
    const group=svg(graph,"g",{"data-edge":id});
    const shaft=svg(group,"line",{stroke:"currentColor"});
    const head=svg(group,"path",{d:"M0 0L-14 -6L-11 0L-14 6Z",fill:"currentColor"});
    const hit=svg(group,"line",{stroke:"transparent","stroke-width":26});
    const name=maps?svg(group,"text",{"text-anchor":"middle",y:9,fill:"currentColor"},id):undefined;
    group.onclick=()=>choose(id);
    return {id,group,shaft,head,name,hit};
  });
  const dot=svg(graph,"circle",{r:6,stroke:"var(--paper)","stroke-width":2,fill:"var(--accent)","pointer-events":"none"});
  const dots=drawing(which,maps?0:1).vertices.map(({id})=>{
    const node=svg(graph,"g",{"data-vertex":id});
    const disk=svg(node,"circle",{stroke:"currentColor",fill:"var(--paper)","stroke-width":2});
    if(id==="G")label(node,true);
    else svg(node,"text",{"text-anchor":"middle",y:9,fill:"currentColor"},id);
    return {node,id,disk};
  });
  if(!maps){
    const rule=svg(graph,"g",{transform:`translate(${origin.x} ${origin.y})`,color:"var(--accent)"});
    svg(rule,"text",{"text-anchor":"end",x:-24,y:9,fill:"currentColor"},"Card G");
    label(rule,false);
  }
  return (p:number,path:Path,q:number,tight:boolean,trace:boolean)=>{
    const frame=drawing(which,p,tight);
    const active=progressOn(path,q);
    graph.setAttribute("aria-label",frame.status+" Selected path "+path.name+". "+path.reason);
    const point=trace?tracer(frame,active):undefined;
    dot.setAttribute("visibility",point?"visible":"hidden");
    if(point){
      dot.setAttribute("cx",String(point.x));
      dot.setAttribute("cy",String(point.y));
    }
    for(const {id,node,disk} of dots){
      const place=frame.vertices.find(n=>n.id===id);
      node.style.display=place?"":"none";
      if(place){
        node.setAttribute("transform",`translate(${place.x} ${place.y})`);
        disk.setAttribute("r",String(place.r));
      }
    }
    for(const {id,group,shaft,hit,head,name} of edges){
      const edge=frame.wires.find(w=>w.id===id);
      group.style.display=edge?"":"none";
      if(!edge)continue;
      const {tail:a,tip:b,weight}=edge;
      const isActive=active.arrow.id===id;
      group.classList.toggle("route",path.arrows.some(e=>e.id===id));
      group.classList.toggle("selected",isActive);
      const dx=b.x-a.x,dy=b.y-a.y;
      for(const line of [shaft,hit]){
        line.setAttribute("x1",String(a.x));line.setAttribute("y1",String(a.y));
        line.setAttribute("x2",String(b.x));line.setAttribute("y2",String(b.y));
      }
      shaft.setAttribute("stroke-width",String((isActive?4:2.5)*weight));
      head.setAttribute("transform",`translate(${b.x} ${b.y}) rotate(${Math.atan2(dy,dx)*180/Math.PI}) scale(${weight})`);
      if(name&&edge.label)name.setAttribute("transform",`translate(${edge.label.x} ${edge.label.y})`);
    }
    return frame;
  };
}
