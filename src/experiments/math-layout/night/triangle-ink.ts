import { draw } from "../ink.ts";
import { layout, type Box } from "../layout.ts";
import { svg } from "./dom.ts";
import { formula, linksForTriangle, project, type Segment, type trianglePlan } from "./triangle-reading.ts";

const position = ({x,y}:{x:number;y:number})=>`translate(${x} ${y})`;
const links=linksForTriangle();

function triangle(ink:SVGSVGElement, info:Segment, offset:{x:number;y:number}) {
  const plot=svg(ink,"g",{transform:position(offset)});
  for(let i=0;i<=7;i++){
    const {x,y}=project({x:i,y:i});
    if(i<=6){
      svg(plot,"path",{d:`M${x} 0V266`,stroke:"var(--rule)"});
      svg(plot,"text",{x,y:288,"text-anchor":"middle",class:"tick"},String(i));
    }
    svg(plot,"path",{d:`M0 ${y}H228`,stroke:"var(--rule)"});
    if(i) svg(plot,"text",{x:-12,y:y+5,"text-anchor":"end",class:"tick"},String(i));
  }
  svg(plot,"path",{d:"M0 0V266H228",stroke:"var(--muted)",fill:"none"});
  const {start:p,end:q,dx,dy,P,Q}=info;
  if (dx && dy) {
    svg(plot,"path",{d:`M${p.x} ${p.y}H${q.x}V${q.y}Z`,fill:"var(--tint)"});
    svg(plot,"line",{x1:p.x,y1:p.y,x2:q.x,y2:q.y,stroke:"var(--ink)","stroke-width":2.5});
  }
  const arrow = (id:string,x1:number,y1:number,x2:number,y2:number) => {
    const color=id==="dx"?"var(--teal)":"var(--accent)";
    const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy);
    if (!length) return;
    const axis=svg(plot,"g",{"data-leg":id,transform:`translate(${x1} ${y1}) rotate(${Math.atan2(dy,dx)*180/Math.PI})`});
    svg(axis,"line",{x2:length-9,y2:0,stroke:color,"stroke-width":3});
    svg(axis,"path",{d:`M${length-5} 0l-11 -5v10Z`,fill:color});
  };
  arrow("dx",p.x,p.y,q.x,p.y);
  arrow("dy",q.x,p.y,q.x,q.y);
  if(dx) {
    math(plot,layout("Δx"),24,(p.x+q.x)/2-16,p.y+(dy>0?30:-14),"var(--teal)");
  }
  const tag=(x:number,y:number,name:string)=>{
    svg(plot,"circle",{cx:x,cy:y,r:5,fill:"var(--ink)"});
    const lower=dx!==0&&y===Math.max(p.y,q.y);
    svg(plot,"text",{x:x+(lower?-28:11),y:y+(lower?25:-10),class:"point-label"},name);
  };
  if(!dx&&!dy) tag(p.x,p.y,"P = Q (1, 2)");
  else {
    tag(p.x,p.y,`P (${P.x}, ${P.y})`);
    tag(q.x,q.y,`Q (${Q.x}, ${Q.y})`);
  }
}

function math(parent: SVGElement,box:Box,em:number,x:number,y:number,color:string) {
  const group=svg(parent,"g",{transform:`translate(${x} ${y}) scale(${em/1000})`,fill:color});
  group.append(...draw(box).children);
  return group;
}

export function mountTriangle(host:HTMLElement,plan:ReturnType<typeof trianglePlan>) {
  const {width,height,origin,segment,scale,reading,slots,to,stacked}=plan;
  host.replaceChildren();
  const ink=svg(host,"svg",{viewBox:`0 0 ${width} ${height}`,"aria-hidden":"true"});
  triangle(ink,segment,origin);
  const rule=stacked?"M12 333H358":"M398 10V350";
  svg(ink,"path",{d:rule,stroke:"var(--rule)"});
  for (const part of ["slope","distance"] as const) {
    const {x,y}=slots[part], active=reading===part;
    const fixed=formula(part,segment);
    const title=part==="slope"?"Slope":"Distance";
    svg(ink,"text",{x,y:y-(stacked?46:58),class:"formula-title"},title);
    if (!fixed) {
      svg(ink,"text",{x,y,class:"undefined"},"Undefined   ·   Δx = 0");
      continue;
    }
    const group=math(ink, active?fixed.vacancy:fixed.box,scale,x,y,active?"var(--ink)":"var(--muted)");
    group.dataset["formula"]=part;
    if (!active) group.dataset["member"]=part;
  }
  const label=layout("Δy");
  const mark=links.identities[0]!.id;
  const space=to && svg(ink,"rect",{x:to.x-2,y:to.y-label.rise*scale-3,width:scale*label.width+4,
    height:scale*(label.rise+label.depth)+5,fill:"var(--warm)",stroke:"var(--accent)","stroke-dasharray":"3 3",rx:3});
  if (reading==="distance") {
    const parked=math(ink,label,24,plan.from.x,plan.from.y,"var(--accent)");
    parked.dataset["member"]="triangle";
    parked.dataset["quantity"]=mark;
    parked.dataset["instance"]="graph";
  }
  const traveler=svg(ink,"g",{"data-quantity":mark,"data-origin":"triangle","data-instance":reading==="slope"?"graph":"extra"});
  svg(traveler,"rect",{x:-65,y:-1000*label.rise-30,width:1000*label.width+130,height:1000*(label.rise+label.depth)+60,
    fill:"var(--surface)",rx:95});
  math(traveler,label,1000,0,0,"var(--accent)");
  return (p:number)=>{
    const {point,traveling,destination,owner}=plan.frame(p);
    traveler.setAttribute("transform",position(point)+" scale("+(24+(to?scale-24:0)*p)/1000+")");
    traveler.setAttribute("visibility",traveling?"visible":"hidden");
    traveler.dataset["member"]=owner;
    space?.setAttribute("visibility",destination?"hidden":"visible");
  };
}
