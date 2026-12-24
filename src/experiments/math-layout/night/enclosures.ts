import "katex/dist/katex.css";
import { draw } from "../ink.ts";
import type { Box } from "../layout.ts";
import { cap,enclosure,sides } from "./bracket-model.ts";
import { number,svg } from "./dom.ts";
import { comparison } from "./reference-pair.ts";
import { timeline } from "./timeline.ts";
import "./enclosures.css";

const translate=(x:number,y:number)=>`translate(${1000*x},${1000*y})`;
function assemble(art:SVGSVGElement,side:0|1,x:number){
  const [top,join,bottom]=sides[side];
  const g=svg(art,"g",{"data-side":side,transform:translate(x,0)});
  const piece=(id:string,box:Box)=>{
    const holder=svg(g,"g",{"data-part":id});
    holder.append(...draw(box).children);
    return holder;
  };
  function end(id:string,box:Box,up:boolean){
    const edge=piece(id,box),clipId="edge-"+side+id;
    // Clip only excess straight stem from the long terminal glyphs.
    const mask=svg(svg(art,"defs"),"clipPath",{id:clipId});
    svg(mask,"rect",{x:-10,width:(box.width+.02)*1000,height:(cap+.04)*1000,
      y:1000*(up?-box.rise-.04:box.depth-cap)});
    edge.setAttribute("clip-path","url(#"+clipId+")");
    return edge;
  }
  const a=end("top",top,true),b=end("bottom",bottom,false);
  const extenders=Array.from({length:4},(_,i)=>piece("join"+i,{
    ...join,marks:join.marks.map(m=>({...m,id:m.id+i}))
  }));
  return ({height,segments}:ReturnType<ReturnType<typeof enclosure>["frame"]>)=>{
    a.setAttribute("transform",translate(0,top.rise-height/2));
    b.setAttribute("transform",translate(0,height/2-bottom.depth));
    extenders.forEach((node,i)=>{
      const seam=segments[i];
      node.setAttribute("visibility",seam?"visible":"hidden");
      if(seam)node.setAttribute("transform",translate(0,seam.top+join.rise));
    });
  };
}

export function mount(root:HTMLElement){
  const plan=enclosure();
  root.innerHTML=`<div class="pairing enclosure">
    <section class="panel"><p class="eyebrow">KP · Assembled brackets</p>
      <div class="stage"></div><div class="scrub"></div></section>
    <section class="panel"><p class="eyebrow">Along each side</p>
      <h2 id="parts"></h2>
      <p>The two corners keep their shape. As the ends move apart, more straight pieces fill the space between them.</p>
      <div id="pieces"></div>
      <label><input type="checkbox"> Show joins and the math axis</label>
      <p class="note line">Compare the taller result with the original <a href="./#stretch">case 12</a>. The sheet uses a fixed glyph and still reports its size limit.</p>
    </section></div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const pad=.44;
  const art=svg(at(".stage"),"svg",{role:"img",viewBox:[-pad*1000,-2200,(plan.width+2*pad)*1000,4400].join(" "),
    fill:"currentColor"});
  const left=assemble(art,0,0),right=assemble(art,1,plan.width-plan.partWidth);
  const marks=plan.tracks.map(({end})=>{
    const node=svg(art,"g",{"data-cell":end.id});
    node.append(...draw({width:1,rise:1,depth:0,marks:[{...end,x:0,y:0}]}).children);
    return node;
  });
  const guide=svg(art,"g",{visibility:"hidden","aria-hidden":"true"});
  svg(guide,"path",{d:"M-430 0 H"+(plan.width*1000+430),stroke:"var(--teal)","stroke-width":14,"stroke-dasharray":"65 45"});
  const seams=Array.from({length:5},()=>svg(guide,"path",{
    d:"M-360 0 H0 M"+plan.width*1000+" 0 h360",stroke:"var(--accent)","stroke-width":30
  }));
  const demo=at("#pieces");
  for(const [i,name] of ["Top","Repeat","Bottom"].entries()){
    const part=document.createElement("figure"),caption=document.createElement("figcaption");
    caption.textContent=name!;
    part.append(draw(sides[0][i]!),caption);
    demo.append(part);
  }
  const toggle=root.querySelector<HTMLInputElement>("input")!;
  toggle.onchange=()=>guide.setAttribute("visibility",toggle.checked?"visible":"hidden");
  function paint(p:number){
    const frame=plan.frame(p);
    left(frame);right(frame);
    for(const [i,{x,y,scale}] of frame.marks.entries()){
      const mark=marks[i]!;
      mark.setAttribute("transform",translate(x,y)+" scale("+scale+")");
      if(!plan.tracks[i]!.first)mark.setAttribute("color","var(--accent)");
    }
    const {height,segments}=frame;
    const boundaries=[cap-height/2,...segments.slice(1).map((s,i)=>(s.top+segments[i]!.bottom)/2),height/2-cap];
    seams.forEach((line,i)=>{
      const pos=boundaries[i];
      line.style.display=pos===undefined?"none":"";
      if(pos!==undefined)line.setAttribute("transform",translate(0,pos));
    });
    at("#parts").textContent=number(height)+" em · "+segments.length+" straight "+(segments.length===1?"piece":"pieces");
    art.setAttribute("aria-label","Matrix with rows a b and c d."+(p>.5?" Third row e f.":""));
    art.dataset["height"]=String(height);
  }
  const player=timeline(at(".scrub"),{id:"enclosures",durationMs:4000,
    stops:["Two rows","Open","Three rows"],label:"Enlarge the brackets",paint,
    reading:b=>b===0?"Two rows fit.":b<=1?"Make room around the same center.":"Enter e and f together."});
  const disposeComparison=comparison(root,[plan.source,plan.target]);
  return {pause:player.pause,dispose(){toggle.onchange=null;disposeComparison();player.dispose();root.replaceChildren();}};
}
