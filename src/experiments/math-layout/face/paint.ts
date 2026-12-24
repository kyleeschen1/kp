import { svg } from "../night/dom.ts";
import { joinedInk } from "./joined-ink.ts";
import { face,type Measured } from "./math-face.ts";
import {commands} from "./outline-commands.ts";
import {LayoutGap} from "../layout-values.ts";
import { outline } from "./outlines.ts";
import type { Box,Piece } from "./box.ts";

export function place(path:SVGPathElement,m:Piece){
  const k=m.kind==="glyph"?m.size/face.units:m.size;
  path.setAttribute("transform",`translate(${m.x} ${m.y}) scale(${k} ${m.kind==="glyph"?-k:k})`);
}

export function glyphPath(g:Measured,path:string){
  const angle=g.angle;
  if(!angle)return outline(g.id,path);
  const axis=face.constants.AxisHeight;
  // The source has straight lines between three rigid clusters. No
  // control point within a curved cap may be left behind.
  return commands(angle.source).map(({op,points})=>{
    if(op==="H"||op==="V")throw new LayoutGap(path,"Extended angles need paired outline coordinates.");
    return op+points.map((p,i)=>{
      const dy=points[i|1]!-axis;
      const cap=Math.abs(dy)>face.units;
      if(Math.abs(dy)>=face.units/2&&!cap)
        throw new LayoutGap(path,"No verified angle terminal at this height.");
      const shift=i%2?(cap?Math.sign(dy)*angle.lift:0):(cap===angle.opens?angle.advance:0);
      return p+shift*face.units;
    }).join(" ");
  }).join("");
}

export function paintMark(host:SVGElement,m:Piece){
  const d=m.kind==="glyph"?glyphPath(m.glyph,m.id):`M0 ${-m.height/2}h${m.width}v${m.height}H0Z`;
  const path=svg(host,"path",{d,fill:"currentColor","data-address":m.id,
    "data-occurrence":m.occurrence,"data-symbol":m.symbol,"data-depth":m.level});
  if(m.kind==="glyph")path.setAttribute("data-glyph",m.glyph.id);
  place(path,m);
  return path;
}
export function drawBox(host:Element,box:Box,label:string){
  const h=box.rise+box.depth;
  const view=svg(host,"svg",{role:"img","aria-label":label,class:"equation-face",
    viewBox:`0 ${-box.rise} ${box.width||.01} ${h||.01}`});
  view.style.width=box.width+"em";
  view.style.height=h+"em";
  view.style.maxWidth="none";view.style.overflow="visible";
  view.style.verticalAlign=-box.depth+"em";
  const paths=box.marks.map(m=>paintMark(view,m));
  const select=joinedInk(view,box.marks,paths);
  return {view,paths,select};
}
