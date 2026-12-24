import { svg,number } from "../night/dom.ts";
import type { Instant } from "./orbit.ts";
import type { Run } from "./spring-run.ts";
import { drag } from "./spring-plot.ts";

const resting=236;
const pixels=126;
const xOf=(x:number,range:number)=>resting+x*pixels/range;

export function coil(start:number,end:number,y:number,turns=13,radius=13){
  // Front and back halves meet on a continuous wire. Change the pitch
  // with extension while the wire and spring diameters stay fixed.
  const gap=Math.min(14,(end-start)/6), width=end-start-2*gap;
  const step=width/turns;
  let d=`M${start} ${y}h${gap}`;
  for(let i=0;i<turns;i++){
    const x=start+gap+i*step;
    const back=x+step/2-7;
    d+=`C${x+step/6} ${y-1.34*radius} ${back-step/6} ${y-1.34*radius} ${back} ${y}`+
       `S${x+5*step/6} ${y+1.34*radius} ${x+step} ${y}`;
  }
  return d+`H${end}`;
}

export function apparatus(parent:HTMLElement,signal:AbortSignal,release:(x:number)=>void) {
  const ink=svg(parent,"svg",{viewBox:"0 0 445 218",role:"img"});
  svg(ink,"path",{class:"axes",d:"M22 59V126H420"});
  for(let h=66;h<124;h+=10)svg(ink,"path",{class:"axes",d:`M14 ${h}l8 -7`});
  const spring=svg(ink,"path",{class:"coil"});
  const vector=svg(ink,"path",{class:"velocity"});
  const label=svg(ink,"text",{class:"velocity-label",y:19,"text-anchor":"middle"});
  const block=svg(ink,"g",{class:"mass"});
  svg(block,"rect",{x:-27,y:72,width:54,height:53,rx:2});
  const weight=svg(block,"text",{y:104,"text-anchor":"middle"});
  svg(ink,"line",{class:"guide",x1:resting,x2:resting,y1:155,y2:175});
  svg(ink,"text",{x:resting,y:195,"text-anchor":"middle"},"Equilibrium");
  const ticks=[-1,-.5,0,.5,1].map(t=>{
    const x=xOf(t,1);
    svg(ink,"path",{class:"axes",d:`M${x} 126v8`});
    return svg(ink,"text",{x,y:153,"text-anchor":"middle"});
  });
  const marker=svg(ink,"path",{class:"pointer"});
  svg(ink,"text",{x:395,y:153},"m");
  let scale=.5;
  drag(ink,block,signal,x=>release((x-resting)*scale/pixels));
  return {
    set(run:Run){
      scale=run.scale.x;
      ticks.forEach((tick,i)=>{tick.textContent=number((i-2)*scale/2,2);});
      weight.textContent=number(run.s.massKg)+" kg";
    },
    show(run:Run,{x,v,t}:Instant){
      const center=xOf(x,scale);
      block.setAttribute("transform","translate("+center+")");
      spring.setAttribute("d",coil(22,center-27,98));
      marker.setAttribute("d",`M${center-5} 116h10l-5 9Z`);
      const length=66*v/run.scale.v;
      const tip=center+length;
      const arrow=Math.sign(length)*Math.min(7,Math.abs(length)*.4);
      vector.setAttribute("d",Math.abs(length)<1?"":`M${center} 39H${tip}m${-arrow} -5l${arrow} 5l${-arrow} 5`);
      label.setAttribute("x",String(Math.max(65,Math.min(380,center+length/2))));
      label.textContent=number(v,2)+" m/s";
      ink.setAttribute("aria-label",`${weight.textContent} at ${number(x,3)} m, moving at ${number(v,3)} m/s after ${number(t,3)} s.`);
    }
  };
}
