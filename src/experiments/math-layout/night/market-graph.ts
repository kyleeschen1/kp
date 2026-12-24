import { projectGraphPoint } from "../../../rendering/graph-2d-scene.ts";
import type { Graph2DObject } from "../../../semantic/graph.ts";
import { number,svg } from "./dom.ts";
import { market,profiles,type Outcome } from "./market-model.ts";

const axes:Graph2DObject={id:"market",type:"graph-2d",label:"Market demand",xAxisId:"Q",yAxisId:"P",
  xDomain:[0,18],yDomain:[0,18],width:396,height:234};
const X=(q:number)=>42+projectGraphPoint(axes,{x:q,y:0}).x;
const Y=(p:number)=>24+projectGraphPoint(axes,{x:0,y:p}).y;
const pos=(Q:number,P:number)=>`translate(${X(Q)} ${Y(P)})`;

export const marketPlane={axes,X,Y,pos};
export function marketFrame(host:HTMLElement) {
  const graph=svg(host,"svg",{viewBox:"0 0 474 307","aria-hidden":"true"});
  const guide=svg(graph,"g",{stroke:"var(--rule)",opacity:.3});
  const labels=svg(graph,"g",{class:"tick","font-size":14,fill:"var(--muted)"});
  for(let i=0;i<=18;i+=3){
    svg(guide,"line",{x1:X(i),y1:Y(0),x2:X(i),y2:Y(18)});
    svg(guide,"line",{x1:X(0),y1:Y(i),x2:X(18),y2:Y(i)});
    svg(labels,"text",{x:X(i),y:Y(0)+21,"text-anchor":"middle"},String(i));
    if(i)svg(labels,"text",{x:X(0)-12,y:Y(i)+5,"text-anchor":"end"},String(i));
  }
  svg(labels,"text",{x:8,y:14},"Price");
  svg(labels,"text",{x:X(18),y:302,"text-anchor":"end"},"Market quantity");
  svg(graph,"path",{d:`M${X(0)} ${Y(18)}V${Y(0)}H${X(18)}`,fill:"none",stroke:"var(--axis)","stroke-width":1.5});
  return graph;
}

export function marketGraph(host:HTMLElement) {
  const graph=marketFrame(host);
  const line=(stroke:string)=>svg(graph,"line",{"stroke-width":3.5,stroke,"stroke-linecap":"round"});
  const demand=line("var(--ink)"),cost=line("var(--relation)"),revenue=line("var(--accent)");
  const tag=(text:string,fill:string)=>svg(graph,"text",{fill,class:"market-tag"},text);
  const demandName=tag("Demand","var(--ink)"),costName=tag("MC","var(--relation)"),mr=tag("MR","var(--accent)");
  const cursor=svg(graph,"path",{stroke:"var(--accent)",fill:"none","stroke-width":2.5,"stroke-dasharray":"5 4"});
  const opt=svg(graph,"circle",{r:4,fill:"var(--accent)"});
  const paired=svg(graph,"circle",{r:7,"data-pin":"other",stroke:"var(--accent)",fill:"var(--surface)","stroke-width":3});
  const marker=svg(graph,"circle",{r:7,"data-point":"current",stroke:"var(--surface)",fill:"var(--accent)","stroke-width":2});
  function plot(line:SVGLineElement,q1:number,p1:number,q2:number,p2:number){
    for(const [key,value] of Object.entries({x1:X(q1),y1:Y(p1),x2:X(q2),y2:Y(p2)}))
      line.setAttribute(key,String(value));
  }
  return (result:Outcome,comparison?:Outcome|null)=>{
    host.hidden=result.kind==="conditional";
    if(result.kind==="conditional"){
      host.removeAttribute("aria-label");
      return;
    }
    const {game,A,m,Q,P}=result;
    host.setAttribute("aria-label",profiles[game].name+" on market demand P = "+number(A)+" minus Q. Output "+
      number(Q)+", price "+number(P)+", marginal cost "+number(m)+".");
    plot(demand,0,A,A,0);
    plot(cost,0,m,18,m);
    demandName.setAttribute("transform",pos(2.9,A-1.7));
    costName.setAttribute("transform",pos(16.45,m+.65));
    const monopoly=game==="monopoly";
    for(const node of [revenue,mr,opt]) node.setAttribute("visibility",monopoly?"visible":"hidden");
    if(monopoly){
      plot(revenue,0,A,A/2,0);
      opt.setAttribute("transform",pos(Q,m));
      mr.setAttribute("transform",pos(1.2,A-6.5));
    }
    // The original walkthrough supplies the other duopoly implicitly.
    // A reference table can explicitly choose no pin or any other row.
    const other=comparison!==undefined?comparison:game==="cournot"||game==="bertrand"?
      market(game==="cournot"?"bertrand":"cournot",{A,m}):null;
    paired.setAttribute("visibility",other?.kind==="computed"?"visible":"hidden");
    if(other?.kind==="computed"){
      paired.setAttribute("transform",pos(other.Q,other.P));
      paired.setAttribute("r",other.Q===Q&&other.P===P?"11":"7");
      host.setAttribute("aria-label",host.getAttribute("aria-label")+" "+profiles[other.game].name+
        " output "+number(other.Q)+", price "+number(other.P)+".");
    }
    cursor.setAttribute("d",`M${X(0)} ${Y(P)}H${X(Q)}V${Y(0)}`);
    marker.setAttribute("transform",pos(Q,P));
  };
}
