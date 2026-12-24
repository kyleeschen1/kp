import { number,svg } from "../night/dom.ts";
import type { Pair,PairFrame,Selection } from "./coupled.ts";
import { horizon } from "./orbit.ts";
import { coil } from "./spring-figure.ts";
import { drag } from "./spring-plot.ts";

const centers=[128,362] as const;
const px=(t:number)=>48+400*t/horizon;
const py=(x:number,range:number)=>112-90*x/range;
type Side="left"|"right";
export function together(parent:HTMLElement,chart:HTMLElement,signal:AbortSignal,
  release:(side:Side,x:number)=>void,seek:(p:number)=>void){
  const ink=svg(parent,"svg",{viewBox:"0 0 490 164",role:"img"});
  svg(ink,"path",{d:"M12 47V107H478V47",class:"axes"});
  const wires=Array.from({length:3},()=>svg(ink,"path",{class:"coil"}));
  wires[1]!.classList.add("middle");
  let range=.5;
  function block(title:string,side:Side,mid:number){
    const g=svg(ink,"g",{class:"mass","data-mass":side});
    svg(g,"rect",{x:-22,y:62,width:44,height:44,rx:2});
    svg(g,"text",{y:89,"text-anchor":"middle"},title);
    svg(ink,"path",{d:`M${mid} 46V58M${mid} 109V121`,class:"guide"});
    const measure=svg(ink,"text",{x:mid,y:146,"text-anchor":"middle"});
    drag(ink,g,signal,x=>release(side,(x-mid)*range/68));
    return (x:number)=>{
      const cx=mid+68*x/range;
      g.setAttribute("transform",`translate(${cx})`);
      measure.textContent=title+" = "+number(x,3)+" m";
      return cx;
    };
  }
  const first=block("x₁","left",centers[0]),second=block("x₂","right",centers[1]);
  const graph=svg(chart,"svg",{viewBox:"0 0 480 247",role:"img"});
  drag(graph,graph,signal,x=>seek(Math.max(0,Math.min(1,(x-48)/400))));
  svg(graph,"path",{d:"M48 15V210 M48 112H448",class:"axes"});
  const high=svg(graph,"text",{x:46,y:22,"text-anchor":"end"});
  const low=svg(graph,"text",{x:46,y:209,"text-anchor":"end"});
  for(const t of [0,2,4,6,8]){
    svg(graph,"path",{d:`M${px(t)} 110v5`,class:"axes"});
    svg(graph,"text",{x:px(t),y:234,"text-anchor":"middle"},t+(t===8?" s":""));
  }
  const guide=svg(graph,"line",{y1:13,y2:211,class:"guide"});
  const marks=(["left","right"] as const).map(key=>({
    key,path:svg(graph,"path",{class:"trace "+key}),
    point:svg(graph,"circle",{class:"reading-dot "+key,r:key==="left"?6:5})
  }));
  return {
    set(r:Pair,mode:Selection){
      range=r.range;
      const points=Array.from({length:501},(_,i)=>r.at(i*horizon/500,mode));
      for(const {key,path} of marks)
        path.setAttribute("d","M"+points.map(f=>px(f.t).toFixed(3)+" "+py(f[key].x,range).toFixed(3)).join("L"));
      high.textContent=number(range,2);low.textContent=number(-range,2);
      wires[1]!.style.visibility=r.bridge?"visible":"hidden";
    },
    show(f:PairFrame){
      const a=first(f.left.x),b=second(f.right.x);
      wires[0]!.setAttribute("d",coil(12,a-22,84,8,11));
      wires[1]!.setAttribute("d",coil(a+22,b-22,84,10,11));
      wires[2]!.setAttribute("d",coil(b+22,478,84,8,11));
      const t=String(px(f.t));
      for(const {key,point} of marks){
        point.setAttribute("cx",t);
        point.setAttribute("cy",String(py(f[key].x,range)));
      }
      const label=`After ${number(f.t,3)} s the displacements are ${number(f.left.x,3)} m and ${number(f.right.x,3)} m.`;
      ink.setAttribute("aria-label",label);graph.setAttribute("aria-label","Displacements over time. "+label);
      guide.setAttribute("x1",t);guide.setAttribute("x2",t);
    }
  };
}
