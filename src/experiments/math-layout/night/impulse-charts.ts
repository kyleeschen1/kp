import { number,svg } from "./dom.ts";
import { collision,type Accumulation } from "./net-force.ts";

const xT=(time:number)=>47+time*104;
const yF=(force:number)=>206-force*52;
const digits=(n:number)=>number(n,3);
export function forcePlot(parent:HTMLElement){
  const chart=svg(parent,"svg",{viewBox:"0 0 400 252",role:"img"});
  for(const n of [0,1,2,3]){
    svg(chart,"line",{x1:47,x2:359,y1:yF(n),y2:yF(n),class:n?"grid":"axis"});
    svg(chart,"text",{x:30,y:yF(n)+5},String(n));
    svg(chart,"text",{x:xT(n),y:230},String(n));
  }
  svg(chart,"text",{x:29,y:25},"N");
  svg(chart,"text",{x:380,y:230},"s");
  const fill=svg(chart,"g");
  const lines=collision.map(({start,end,x,y})=>({
    x:svg(chart,"path",{class:"x line-force",d:"M"+xT(start)+" "+yF(x)+" H"+xT(end)}),
    y:svg(chart,"path",{class:"y line-force",d:"M"+xT(start)+" "+yF(y)+" H"+xT(end)})
  }));
  const head=svg(chart,"line",{y1:27,y2:212,class:"head"});
  const read=svg(chart,"text",{y:18});
  const bars=Array.from({length:12},()=>svg(fill,"rect",{y:0}));
  return (value:Accumulation)=>{
    const {time,pieces}=value;
    lines.forEach(item=>item.y.setAttribute("visibility",value.kind==="vector"?"visible":"hidden"));
    const x=xT(time);
    head.setAttribute("x1",String(x));head.setAttribute("x2",String(x));
    read.setAttribute("x",String(x));
    read.textContent=digits(time)+" s";
    bars.forEach((bar,i)=>{
      const area=pieces[i];
      if(!area){bar.setAttribute("width","0");return;}
      const amount=area.x||area.y||0;
      bar.setAttribute("x",String(xT(area.start)));
      bar.setAttribute("width",String(104*area.duration));
      bar.setAttribute("y",String(yF(amount)));
      bar.setAttribute("height",String(yF(0)-yF(amount)));
      bar.setAttribute("class",area.x?"x":"y");
    });
    chart.setAttribute("aria-label","Net horizontal force is 2 N for one second, then zero."+
      (value.kind==="vector"?" Vertical force is zero, then 3 N for two seconds.":"")+
      " Shaded through "+digits(time)+" seconds.");
  };
}

export function momentumPlot(parent:HTMLElement){
  const art=svg(parent,"svg",{viewBox:"0 0 400 252",role:"img"});
  const axis=svg(art,"path",{class:"axis"});
  const v=svg(art,"g");
  svg(v,"text",{x:133,y:22},"6");
  svg(v,"text",{x:126,y:104},"Δpᵧ");
  const projection=svg(v,"path",{class:"y step"});
  const h=svg(art,"text",{},"Δpₓ");
  const trail=svg(art,"path",{class:"x step"});
  const end=svg(art,"text",{},"2");
  const arrow=svg(art,"path",{class:"result"});
  const tip=svg(art,"path",{class:"arrowhead"});
  const origin=svg(art,"circle",{r:4});
  return (state:Accumulation)=>{
    const both=state.kind==="vector";
    const x=both?160:55,y=both?208:135,unit=both?31:134;
    const dx=state.x*unit,dy=both?-state.y*unit:0;
    axis.setAttribute("d",`M${x-18} ${y} H${both?302:355}${both?" M160 218 V12":""}`);
    origin.setAttribute("cx",String(x));origin.setAttribute("cy",String(y));
    v.setAttribute("visibility",both?"visible":"hidden");
    projection.setAttribute("d",`M${x+dx} ${y} v${dy}`);
    trail.setAttribute("d",`M${x} ${y} h${dx}`);
    end.setAttribute("x",String(x+2*unit));end.setAttribute("y",String(y+22));
    h.setAttribute("x",String(x+unit));h.setAttribute("y",String(y+22));
    // Shorten the shaft by the actual head length, including tiny
    // nonzero impulses. At rest there is no direction to draw.
    const len=Math.hypot(dx,dy),base=Math.min(14,len*.6);
    const dir=len?Math.atan2(dy,dx):0;
    arrow.setAttribute("d",len?`M${x} ${y} l${dx*(1-base/len)} ${dy*(1-base/len)}`:"");
    tip.setAttribute("d",len?`M0 0 L${-base} ${-base*.42} v${base*.84} Z`:"");
    tip.setAttribute("transform",`translate(${x+dx} ${y+dy}) rotate(${dir*180/Math.PI})`);
    art.setAttribute("aria-label","Change in momentum in newton seconds. Horizontal "+digits(state.x)+
      (both?", vertical "+digits(state.y):"")+".");
  };
}
