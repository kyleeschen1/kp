import {batch,counts,shared,variance} from "./averaging.ts";
import {svg,number} from "./dom.ts";

const x=(n:number)=>48+97*Math.log10(n);
const y=(v:number)=>260-22*v;
export const label=(n:number)=>n.toLocaleString("en-US");
export function varianceChart(host:HTMLElement){
  const paper=svg(host,"svg",{viewBox:"0 0 484 324",role:"img",class:"average-chart"});
  const levels=[0,shared,5,10];
  for(const level of levels){
    const color=level===shared?"var(--accent)":"var(--muted)";
    svg(paper,"line",{x1:48,y1:y(level),x2:436,y2:y(level),
      stroke:level===shared?color:"var(--rule)","stroke-width":level===shared?2:1});
    svg(paper,"text",{x:34,y:y(level)+5,"text-anchor":"end",fill:color},String(level));
  }
  for(const n of [1,10,100,1000,10000]){
    svg(paper,"text",{x:x(n),y:284,"text-anchor":"middle",fill:"currentColor"},label(n));
    svg(paper,"line",{x1:x(n),y1:260,x2:x(n),y2:265,stroke:"currentColor"});
  }
  svg(paper,"text",{x:242,y:314,"text-anchor":"middle",fill:"var(--muted)"},"Count n · logarithmic scale");
  svg(paper,"text",{x:48,y:19,fill:"currentColor"},"Variance of the mean");
  const scale=variance(1).independent;
  const path=Array.from({length:401},(_,i)=>{
    const n=10**(i/100);
    return (i?"L":"M")+x(n)+" "+y(shared+scale/n);
  }).join("");
  svg(paper,"path",{d:path,stroke:"var(--teal)","stroke-width":3,fill:"none"});
  svg(paper,"text",{x:223,y:190,fill:"var(--accent)"},"Limit = 1");
  svg(paper,"path",{d:"M267 198V238",stroke:"var(--accent)","stroke-dasharray":"4 4"});
  for(const n of counts)svg(paper,"circle",{cx:x(n),cy:y(variance(n).total),r:4,fill:"var(--teal)"});
  const mover=svg(paper,"g");
  svg(mover,"circle",{r:8,fill:"var(--teal)",stroke:"var(--surface)","stroke-width":2});
  return (n:number)=>{
    const {total}=variance(n);
    mover.setAttribute("transform",`translate(${x(n)} ${y(total)})`);
    paper.setAttribute("aria-label","Variance at "+label(n)+" readings is "+number(total,5)+". The limit is 1.");
  };
}

const dx=(e:number)=>192+34*e;
export function batchChart(host:HTMLElement){
  const paper=svg(host,"svg",{viewBox:"0 0 384 204",class:"shifts",role:"img"});
  for(const e of [-4,-3,0,3,4]){
    svg(paper,"line",{x1:dx(e),x2:dx(e),y1:12,y2:166,stroke:e?"var(--rule)":"var(--muted)"});
    svg(paper,"text",{x:dx(e),y:191,"text-anchor":"middle",fill:"currentColor"},e>0?"+"+e:number(e));
  }
  const rows=batch(10,1).map(({id,error})=>{
    const row=svg(paper,"g",{transform:"translate(0 "+(id*15+4)+")","data-reading":id});
    svg(row,"text",{x:12,y:5,fill:"var(--muted)"},String(id));
    svg(row,"circle",{cx:dx(error),r:4,stroke:"var(--teal)",fill:"var(--surface)","stroke-width":2});
    const line=svg(row,"line",{x1:dx(error),stroke:"var(--accent)","stroke-width":2});
    const dot=svg(row,"circle",{r:5,fill:"var(--accent)"});
    return {row,dot,line};
  });
  return (n:number,offset:1|-1)=>{
    const points=batch(n,offset);
    rows.forEach(({row,dot,line},i)=>{
      const point=points[i];
      if(!point){row.setAttribute("display","none");return;}
      row.removeAttribute("display");
      dot.setAttribute("cx",String(dx(point.reading)));
      line.setAttribute("x2",String(dx(point.reading)));
    });
    paper.setAttribute("aria-label","Individual errors "+points.map(p=>p.error).join(", ")+
      ". Add "+offset+" to each to get "+points.map(p=>p.reading).join(", ")+".");
  };
}
