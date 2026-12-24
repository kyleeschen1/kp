import {svg} from "../night/dom.ts";
import {graph,table,label,matrix,parent,receiver} from "./transfer-panes.ts";
import {transferPhase,type Transfer} from "./transfer-model.ts";
import {flight,space,clipAt,parentPose} from "./transfer-space.ts";

export function transferInk(host:HTMLElement,model:Transfer,copy:boolean,moving:boolean){
  const {route,payload,origin}=model;
  const [a,b]=Array.from(host.querySelectorAll<HTMLElement>(".viewport"),node=>{node.replaceChildren();return parent(node);});
  const source=a!,target=b!;
  const area=host.querySelector<SVGSVGElement>(".crossing")!;
  area.replaceChildren();
  const content=route==="table"?table(source.layer):undefined;
  const from=content?{x:62,y:53,size:22}:graph(source.layer,model.segment);
  const exit=content?.cell??svg(source.layer,"g",{transform:`translate(${from.x} ${from.y})`});
  const into=receiver(target.layer,model);
  const clip=svg(svg(area,"defs"),"clipPath",{id:"transfer-limit"});
  const mask=svg(clip,"rect");
  const bridge=svg(area,"g",{"clip-path":"url(#transfer-limit)","data-layer":"bridge"});
  const line=svg(area,"line",{stroke:"var(--accent)","stroke-width":1.25,"stroke-dasharray":"2 3"});
  const tag=host.querySelector<HTMLButtonElement>(".attachment")!;
  tag.textContent=model.note;

  function instance(id:string){
    const group=label(exit,payload);
    group.dataset["instance"]=id;
    group.dataset["origin"]=origin;
    group.setAttribute("transform","scale("+from.size+")");
    return group;
  }
  const parked=copy?instance("original"):undefined;
  const carrier=instance(copy?"copy":"original");
  carrier.dataset["traveler"]="true";
  const hit=svg(carrier,"rect",{x:-.08,y:-payload.rise-.12,width:payload.width+.16,
    height:payload.rise+payload.depth+.24,fill:"transparent",class:"hit"});
  hit.onclick=()=>tag.click();

  let coords=space(area,source,target),progress=0,alive=true;
  function paint(p:number){
    progress=p;
    const {t,reserve,owner,release,carrier:active}=transferPhase(p,copy);
    // Keep the graph's vertical leg vertical even as the source slides.
    const left=parentPose(coords.start,p,1,moving,route==="table"),right=parentPose(coords.end,p,-1,moving);
    source.layer.setAttribute("transform",matrix(left.local));
    target.layer.setAttribute("transform",matrix(right.local));
    content?.release(release);into.paint(reserve,t);
    const sourceSlot=left.world.translate(from.x,from.y);
    const start=sourceSlot.scale(from.size);
    const end=right.world.translate(into.x,into.y).scale(into.size);
    const world=owner==="source"?start:owner==="receiver"?end:flight(start,end,t,coords.stacked);
    const home=owner==="source"?exit:owner==="receiver"?into.destination:bridge;
    if(carrier.parentNode!==home)home.append(carrier);
    // The formula already owns em scaling. Resolve the live world pose
    // through the receiving parent's inverse so it is applied exactly once.
    const local=owner==="source"?sourceSlot.inverse().multiply(world):
      owner==="receiver"?end.inverse().multiply(world):world;
    carrier.setAttribute("transform",matrix(local));
    carrier.dataset["owner"]=owner;
    carrier.setAttribute("visibility",active?"visible":"hidden");
    if(parked)carrier.setAttribute("opacity",String(Math.min(1,t*12)));
    const bounds=clipAt(coords,t);
    for(const [name,value] of Object.entries(bounds))mask.setAttribute(name,String(value));
    const middle=world.transformPoint({x:payload.width/2,y:payload.depth});
    const visible=middle.x>=bounds.x&&middle.x<=bounds.x+bounds.width&&middle.y>=bounds.y&&middle.y<=bounds.y+bounds.height;
    const x=Math.max(78,Math.min(coords.w-78,middle.x)),y=coords.h-22;
    tag.style.left=x+"px";
    tag.hidden=!visible;
    line.setAttribute("visibility",visible?"visible":"hidden");
    line.setAttribute("x1",String(middle.x));line.setAttribute("y1",String(middle.y));
    line.setAttribute("x2",String(x));line.setAttribute("y2",String(y));
    host.dataset["owner"]=owner;
  }
  function measure(){
    if(alive){coords=space(area,source,target);paint(progress);}
  }
  const observer=new ResizeObserver(measure);
  for(const pane of [source,target]){
    observer.observe(pane.host);
    pane.host.addEventListener("scroll",measure,{passive:true});
  }
  return {paint,dispose(){
    alive=false;
    observer.disconnect();
    for(const pane of [source,target])pane.host.removeEventListener("scroll",measure);
  }};
}
