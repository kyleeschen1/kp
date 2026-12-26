import {plot,snap,type sample} from "./model.ts";
import {coordinates,geometry} from "./drawing.ts";

// Only a change in allocated size rebuilds the grid. Ordinary scrubbing
// moves the two marks, their projection guides and the tangent.
export function bindPlot(root:HTMLElement,rate:boolean,setX:(value:number)=>void){
  const svg=root.querySelector("svg")!;
  const find=(key:string)=>svg.querySelector<SVGElement>("."+key)!;
  const field=find("field"),curve=find("curve"),guide=find("guide"),marker=find("marker");
  const tag=find("name"),pair=svg.querySelector(".pair"),tangent=svg.querySelector(".tangent");
  let frame:ReturnType<typeof plot>|undefined;
  let last:ReturnType<typeof sample>|undefined;
  function paint(r:ReturnType<typeof sample>){
    last=r;
    if(!frame)return;
    const d=geometry(frame,r);
    marker.setAttribute("transform",rate?d.rate:d.marker);
    guide.setAttribute("d",rate?d.slopeGuide:d.vertical);
    tangent?.setAttribute("transform",d.tangent);
    if(pair){
      pair.textContent=d.text;
      pair.setAttribute("transform",d.label);
      pair.setAttribute("text-anchor",d.anchor);
    }
    const text=rate?"Derivative":"Height";
    svg.setAttribute("aria-label",text+" at "+r.x+" is "+(rate?r.slope:r.height));
  }
  function size(width:number,height:number){
    if(!width||!height)return;
    frame=plot(width,height);
    svg.setAttribute("viewBox",`0 0 ${width} ${height}`);
    field.innerHTML=coordinates(frame);
    curve.setAttribute("d",rate?frame.derivative:frame.curve);
    // The curve label sits inside the branch. The outer margin can
    // disappear entirely in the adjacent or narrow presentation.
    const {o,name,rateName}=frame;
    const size=width<440?22:25;
    svg.style.setProperty("--letter",size+"px");
    const x=rate?Math.max(5,rateName.x-size*2.32):name.x+14;
    const y=rate?rateName.y-size*1.65:name.y-size*.54;
    tag.setAttribute("transform",`translate(${x} ${y})`);
    find("x").setAttribute("transform",`translate(${width-size*.75} ${o.y-size*1.15})`);
    find("y").setAttribute("transform",`translate(${o.x+11} 3)`);
    if(last)paint(last);
  }
  const observer=new ResizeObserver(entries=>{
    const box=entries[0]!.contentRect;
    size(box.width,box.height);
  });
  observer.observe(root);

  let drag:{id:number;matrix:DOMMatrix}|undefined;
  function move(e:PointerEvent){
    if(!frame||drag?.id!==e.pointerId)return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(drag.matrix);
    setX(snap((p.x-frame.o.x)/frame.pitch));
  }
  svg.onpointerdown=e=>{
    if(drag||e.button!==0)return;
    const matrix=svg.getScreenCTM()?.inverse();
    if(!matrix)return;
    drag={id:e.pointerId,matrix};
    svg.setPointerCapture(e.pointerId);
    root.toggleAttribute("data-drag",true);
    move(e);
  };
  svg.onpointermove=move;
  svg.onlostpointercapture=()=>{
    drag=undefined;
    root.removeAttribute("data-drag");
  };
  return paint;
}
