import {axes,marks,path} from "./drawing.ts";
import {frame,treatments,type Study,type Settings,type Treatment} from "./studies.ts";

export type Notate=(label:string)=>string;
export function plate(s:Study,mode:Treatment,c:Settings,width:number,t:number,notate:Notate){
  const g=frame(s,width,c);
  const {marks:grid,labels}=axes(s,g,c,mode);
  const id="clip-"+s.id+"-"+mode;
  // Labels stay in the document's font. Only their anchors scale with the drawing.
  const ticks=labels.map(({x,y,side,value})=>
    `<span class="tick ${side}" style="left:${100*x/g.width}%;top:${100*y/g.height}%">${notate(value)}</span>`).join("");
  const drawing=`<svg aria-hidden="true" viewBox="0 0 ${g.width} ${g.height}">
    <defs><clipPath id="${id}"><rect x="${g.left}" y="${g.top}" width="${g.graph.width}" height="${g.graph.height}"/></clipPath></defs>
    ${grid.map(path).join("")}
    <g class="ink" clip-path="url(#${id})">${marks(s,g,c,t).map(path).join("")}</g>
  </svg>${ticks}`;
  return {g,drawing};
}
export function figure(s:Study,mode:Treatment,c:Settings,t:number,notate:Notate){
  return `<figure data-mode="${mode}">
    <figcaption>${treatments[mode]}</figcaption>
    <div class="plane" role="img" aria-label="${s.title}, ${treatments[mode]}. ${s.note}">${plate(s,mode,c,348,t,notate).drawing}</div>
  </figure>`;
}
