import {marketFrame,marketPlane} from "../night/market-graph.ts";
import {svg} from "../night/dom.ts";
import {curves,pair,title,type Equilibrium} from "./shock-model.ts";
const {X,Y,pos}=marketPlane;

export function paperPlot(host:HTMLElement,old:Equilibrium,next:Equilibrium){
  host.replaceChildren();
  const graph=marketFrame(host);
  const line=(data:readonly number[])=>`M${X(data[0]!)} ${Y(data[1]!)}L${X(data[2]!)} ${Y(data[3]!)}`;
  const same=old.P===next.P&&old.Q===next.Q;
  host.setAttribute("aria-label",title(old.game)+". Original "+pair(old)+". Final "+pair(next)+
    ". Demand intercept from "+old.A+" to "+next.A+". Marginal cost from "+old.m+" to "+next.m+".");
  const before=curves(old),after=curves(next);
  const dynamic=svg(graph,"g",{"data-live":""});
  const paths=after.map(({id,end},i)=>{
    const previous=before[i]!.end;
    const color=id==="MC"?"var(--relation)":id==="demand"?"var(--ink)":"var(--accent)";
    const changed=end.some((n,k)=>n!==previous[k]);
    if(changed)svg(graph,"path",{d:line(previous),stroke:color,"data-original":id,"stroke-width":2,"stroke-dasharray":"6 5"});
    svg(graph,"path",{d:line(end),stroke:color,"data-final":id,"stroke-width":2.5});
    return changed?svg(dynamic,"path",{stroke:color,"stroke-width":1.75,opacity:.55}):undefined;
  });
  // Only one printed mark per endpoint. A changing cursor belongs to the
  // interior. A pure rewrite uses one concentric reading of the same point.
  if(old.game==="monopoly"){
    for(const value of same?[old]:[old,next]){
      svg(graph,"path",{d:`M${X(value.Q)} ${Y(value.m)}V${Y(value.P)}`,
        stroke:"var(--axis)","stroke-width":1.25,"stroke-dasharray":"3 3"});
      svg(graph,"rect",{x:X(value.Q)-3.5,y:Y(value.m)-3.5,width:7,height:7,fill:"var(--accent)"});
    }
  }
  for(const [name,value] of [["old",old],["new",next]] as const){
    const point=svg(graph,"circle",{"data-end":name,transform:pos(value.Q,value.P),r:name==="old"?8:6,
      stroke:name==="old"?"var(--ink)":"var(--surface)",fill:name==="old"?"var(--surface)":"var(--relation)","stroke-width":2.5});
    svg(point,"title",{},(name==="old"?"Before · ":"After · ")+pair(value));
  }
  const now=svg(graph,"circle",{"data-current":"",r:5,stroke:"var(--surface)",fill:"var(--accent)","stroke-width":1.5});
  return (value:Equilibrium)=>{
    const inner=(value.Q!==old.Q||value.P!==old.P)&&(value.Q!==next.Q||value.P!==next.P);
    for(const node of [now,dynamic])node.setAttribute("visibility",inner?"visible":"hidden");
    if(!inner)return;
    now.setAttribute("transform",pos(value.Q,value.P));
    curves(value).forEach(({end},i)=>paths[i]?.setAttribute("d",line(end)));
  };
}
