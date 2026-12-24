import { svg } from "../night/dom.ts";
import { joinedInk } from "./joined-ink.ts";
import { face } from "./math-face.ts";
import { outline } from "./outlines.ts";
import type { Box,Piece } from "./box.ts";

export function place(path:SVGPathElement,m:Piece){
  const k=m.kind==="glyph"?m.size/face.units:m.size;
  path.setAttribute("transform",`translate(${m.x} ${m.y}) scale(${k} ${m.kind==="glyph"?-k:k})`);
}

export function paintMark(host:SVGElement,m:Piece){
  const d=m.kind==="glyph"?outline(m.glyph.id,m.id):`M0 ${-m.height/2}h${m.width}v${m.height}H0Z`;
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
