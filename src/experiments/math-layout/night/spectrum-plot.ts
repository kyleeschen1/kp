import {svg} from "./dom.ts";
import type {Bin,Complex,sampleBin} from "./four-sample.ts";

type Sample=ReturnType<typeof sampleBin>;
const origin={re:0,im:0};
function vector(parent:SVGSVGElement,name:string){
  const group=svg(parent,"g",{class:name});
  const body=svg(group,"path",{class:"shaft"});
  const head=svg(group,"path",{class:"tip"});
  return (from:Complex,to:Complex,unit:number)=>{
    const x=(to.re-from.re)*unit,y=-(to.im-from.im)*unit;
    const length=Math.hypot(x,y);
    const size=Math.min(12,length*.46);
    group.setAttribute("transform",`translate(${125+from.re*unit} ${125-from.im*unit}) rotate(${Math.atan2(y,x)*180/Math.PI})`);
    group.setAttribute("visibility",length?"visible":"hidden");
    body.setAttribute("d","M0 0 H"+(length-size));
    head.setAttribute("d",`M${length} 0 l${-size} ${size*.48} v${-size*.96} Z`);
  };
}

export function plotComplex(host:HTMLElement,kind:"unit"|"weighted"|"sum"){
  const figure=document.createElement("figure");
  figure.innerHTML=`<figcaption class="eyebrow"></figcaption>`;
  figure.querySelector("figcaption")!.textContent=kind==="unit"?"1 · Rotate":kind==="weighted"?"2 · Multiply":"3 · Add";
  host.append(figure);
  const art=svg(figure,"svg",{viewBox:"0 0 250 250","aria-hidden":"true"});
  svg(art,"path",{d:"M17 125 H233 M125 17 V233",class:"axis"});
  svg(art,"text",{x:228,y:114},"Re");svg(art,"text",{x:141,y:20},"Im");
  const ring=svg(art,"circle",{cx:125,cy:125,class:"unit-ring"});
  const scale=svg(art,"text",{x:20,y:239},"1 unit");
  const paths=Array.from({length:4},()=>vector(art,"step"));
  const arrow=vector(art,kind);
  const result=svg(art,"circle",{class:"point",r:5.5});
  const caption=document.createElement("p");
  figure.append(caption);
  return (bin:Bin,state:Sample,label:string)=>{
    const accumulating=kind==="sum";
    const radius=accumulating?bin.radius:1;
    const unit=82/radius;
    ring.setAttribute("r",String(unit));
    scale.textContent="1";
    scale.setAttribute("x",String(125+unit+13));
    scale.setAttribute("y","145");
    paths.forEach((paint,i)=>{
      const prior=bin.steps[i]!;
      if(accumulating&&i<state.n)paint(prior.before,prior.after,unit);
      else paint(origin,origin,unit);
    });
    const target=state[kind];
    arrow(accumulating?state.step.before:origin,target,unit);
    result.setAttribute("cx",String(125+unit*target.re));
    result.setAttribute("cy",String(125-unit*target.im));
    caption.textContent=label;
  };
}
