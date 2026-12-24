import {createGraph3DObject,type Surface3DObject} from "../../../semantic/graph.ts";
import {renderGraph3DToSvg,projectGraphPoint3D} from "../../../rendering/graph-svg.ts";
import {contours,sample,type Axis,type Quartic} from "./fourth-order.ts";
import {svg} from "./dom.ts";

const screen=(x:number,y:number)=>({x:150+x*114,y:150-y*114});
type Point={x:number;y:number};
function line(points:readonly Point[]){
  return points.map(({x,y},i)=>(i?"L":"M")+x.toFixed(3)+" "+y.toFixed(3)).join("");
}
function point(parent:SVGElement){
  const dot=svg(parent,"circle",{r:6,class:"probe"});
  return ({x,y}:Point)=>{
    dot.setAttribute("cx",String(x));
    dot.setAttribute("cy",String(y));
  };
}

function plot(parent:HTMLElement,label:string,x:string,y:string){
  const paper=svg(parent,"svg",{viewBox:"0 0 300 300",role:"img","aria-label":label});
  svg(paper,"rect",{x:36,y:36,width:228,height:228,fill:"none",stroke:"var(--rule)"});
  svg(paper,"path",{d:"M36 150H264 M150 36V264",stroke:"var(--muted)"});
  const labels=svg(paper,"g",{"text-anchor":"middle",fill:"currentColor"});
  svg(labels,"text",{x:281,y:155},x);
  svg(labels,"text",{x:150,y:25},y);
  for(const sign of [-1,1]){
    const value=sign===-1?"−1":"1";
    svg(labels,"text",{x:screen(sign,0).x,y:283},value);
    svg(labels,"text",{x:18,y:screen(0,sign).y+5},value);
  }
  parent.replaceChildren(paper);
  return paper;
}

function map(parent:HTMLElement,q:Quartic,axis:Axis){
  const paper=plot(parent,"Level curves with the "+axis+"-axis selected","x","y");
  const clip=svg(svg(paper,"defs"),"clipPath",{id:"quartic-frame"});
  svg(clip,"rect",{x:36,y:36,width:228,height:228});
  const frame=svg(paper,"g",{"clip-path":"url(#quartic-frame)"});
  for(const {height,points} of contours(q.a)){
    if(points.length===1)svg(frame,"circle",{cx:150,cy:150,r:5,fill:"currentColor"});
    else svg(frame,"path",{d:line(points.map(p=>screen(p.x,p.y))),fill:"none",
      "data-height":height,stroke:height===0?"currentColor":"var(--teal)",
      "stroke-width":height===0?3:1.6,"stroke-dasharray":height<0?"5 3":"none"});
  }
  svg(frame,"path",{d:axis==="x"?"M36 150H264":"M150 36V264",class:"cut","stroke-dasharray":"10 4"});
  return point(paper);
}

function surface(q:Quartic){
  const graph=createGraph3DObject({id:"fourth",label:"Surface for a = "+q.a,
    xAxisId:"quartic.x",yAxisId:"quartic.y",zAxisId:"quartic.z",
    xDomain:[-1,1],yDomain:[-1,1],zDomain:[-1,2],width:300,height:300,
    shadow:{enabled:false},surfaceQuality:"interactive",
    camera:{origin:[150,175],azimuthDegrees:32,elevationDegrees:38,scale:66}});
  const model:Surface3DObject={id:q.source.id,type:"surface-3d",graphId:graph.id,
    expression:q.source.output.expression,label:graph.label,equation:"x^2+("+q.a+")y^4",
    xDomain:graph.xDomain,yDomain:graph.yDomain,xSampleCount:13,ySampleCount:13};
  const div=document.createElement("div");
  div.innerHTML=renderGraph3DToSvg([graph,model],graph);
  const paper=div.querySelector("svg")!;
  // The selected section is a guide drawn through the mesh, including hidden parts.
  const guide=svg(paper,"path",{class:"cut"});
  const label=svg(paper,"text",{fill:"currentColor","text-anchor":"middle"});
  const move=point(paper);
  const project=(p:ReturnType<Quartic["section"]>)=>projectGraphPoint3D(graph,p);
  return {paper,move:(p:ReturnType<Quartic["section"]>)=>move(project(p)),select(axis:Axis){
    guide.setAttribute("d",line(sample(t=>project(q.section(axis,t)))));
    const end=project(q.section(axis,1));
    label.setAttribute("x",String(end.x+(axis==="x"?24:-24)));
    label.setAttribute("y",String(end.y+6));
    label.textContent="+"+axis;
  }};
}

export function plots(contour:HTMLElement,solid:HTMLElement,section:HTMLElement){
  const cache=new Map<Quartic,ReturnType<typeof surface>>();
  return (q:Quartic,axis:Axis)=>{
    const model=cache.get(q)??surface(q);
    cache.set(q,model);
    solid.replaceChildren(model.paper);
    model.select(axis);
    const locate=map(contour,q,axis);
    const paper=plot(section,"Height along the "+axis+"-axis",axis,"f");
    svg(paper,"path",{d:line(sample(t=>screen(t,q.section(axis,t).z))),class:"cut"});
    const follow=point(paper);
    return (t:number)=>{
      const p=q.section(axis,t);
      model.move(p);
      locate(screen(p.x,p.y));
      follow(screen(t,p.z));
      return p;
    };
  };
}
