import {paintMark,place} from "../face/paint.ts";
import {face} from "../face/math-face.ts";
import {svg} from "../night/dom.ts";
import {opticalFamily} from "./optical-forms.ts";
import {degreeFlight,opticalPowers} from "./optical-motion.ts";

function drawing(host:Element,viewBox:string,label:string){
  return svg(host,"svg",{role:"img","aria-label":label,viewBox,fill:"currentColor"});
}
function measure(host:SVGElement){
  const path=svg(host,"path",{stroke:"var(--axis)",fill:"none","stroke-width":"1","vector-effect":"non-scaling-stroke"});
  return (x:number,y:number,w:number)=>{
    path.setAttribute("d",`M${x} ${y}v.026h${w}v-.026`);
  };
}
export function powers(host:HTMLElement){
  const p=opticalPowers();
  const view=drawing(host,"-.06 -1.03 1.7 1.28","x to the power x to the power x");
  const marks=[0,1,2].map(i=>({
    path:svg(view,"path",{"data-level":i,fill:i===0?"currentColor":i===1?"var(--accent)":"var(--relation)"}),
    tick:measure(view)
  }));
  const out=host.appendChild(document.createElement("p"));
  out.className="note";
  return (t:number)=>{
    const {marks:positions}=p.sample(t);
    positions.forEach(({d,x,y,advance,size,glyph},i)=>{
      const {tick,path}=marks[i]!;
      path.setAttribute("d",d);
      path.setAttribute("transform",`translate(${x} ${y}) scale(${size/face.units} ${-size/face.units})`);
      path.setAttribute("data-optical",glyph??"between");
      tick(x,y+.04,advance);
    });
    out.textContent="Advances in em · "+positions.map(m=>Number(m.advance.toFixed(4))).join(" · ");
  };
}
export function flight(host:HTMLElement){
  const f=degreeFlight();
  const view=drawing(host,"-1.96 -1.98 3.92 2.42",f.proof.steps[0]!.reading);
  const marks=f.tracks.map(({to,part})=>{
    const path=paintMark(view,to);
    if(part==="coefficient"){
      path.dataset["origin"]=f.m.occurrence;path.setAttribute("color","var(--accent)");
    }
    if(part==="power")path.setAttribute("color","var(--relation)");
    path.dataset["part"]=part;
    return path;
  });
  const out=host.appendChild(document.createElement("p"));
  out.className="note";
  return (p:number)=>{
    const frame=f.sample(p);
    frame.positions.forEach(({x,y,size,opacity},i)=>{
      const {to,part}=f.tracks[i]!,path=marks[i]!;
      place(path,{...to,x,y,size});
      if(part==="coefficient"){
        path.setAttribute("d",frame.d);
        path.setAttribute("data-glyph",frame.glyph??"between");
      }
      path.setAttribute("opacity",String(opacity));
    });
    view.setAttribute("aria-label",p===0?f.proof.steps[0]!.reading:p===1?f.proof.steps[1]!.reading:
      "A copy of the 2 above x becomes the coefficient. The exponent of y stays put.");
    out.textContent=frame.level===1?"The exponent above x is the source.":frame.level===0?
      "The exponent decreases by 1.":"The copy now takes "+frame.advance.toFixed(4)+" em.";
  };
}
export function variations(host:HTMLElement){
  const controls=host.querySelector("form")!;
  const sliders=Array.from(controls.querySelectorAll<HTMLInputElement>("input"));
  const figures=[..."xo2"].map(s=>{
    const family=opticalFamily(s);
    const figure=host.querySelector(".drawings")!.appendChild(document.createElement("figure"));
    const view=drawing(figure,"-.19 -.84 1.24 1.06","Drawing of "+s);
    const tick=measure(view),path=svg(view,"path",{transform:`scale(${1/face.units} ${-1/face.units})`});
    const text=figure.appendChild(document.createElement("figcaption"));text.className="note";
    return {family,path,tick,text};
  });
  function update(){
    const value=(name:string)=>controls.querySelector<HTMLInputElement>("#"+name)!.valueAsNumber;
    const level=value("optical-size")/100,width=value("design-width")/100;
    const weight=value("design-weight"),slant=value("slant")/100;
    for(const {family,path,tick,text} of figures){
      const {d,advance}=family.sample(level,{width,slant,weight});
      path.setAttribute("d",d);
      tick(0,.068,advance);
      text.textContent=advance.toFixed(3)+" em";
    }
    for(const slider of sliders){
      const read=slider.id==="optical-size"?["Body","Script","Small script"][level]??String(level):
        slider.id==="design-width"?slider.value+"%":slider.id==="slant"?String(slant):slider.value;
      slider.parentElement!.querySelector("output")!.textContent=read;
      slider.setAttribute("aria-valuetext",read);
    }
  }
  controls.addEventListener("input",update);
  controls.querySelector("button")!.onclick=()=>{controls.reset();update();};
  update();
  return ()=>{
    controls.removeEventListener("input",update);
    controls.querySelector("button")!.onclick=null;
  };
}
