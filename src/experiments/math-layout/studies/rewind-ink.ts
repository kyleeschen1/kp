import {svg} from "../night/dom.ts";
import {sampleExchange,type Packet,type Book} from "./exchanges.ts";

export function stage(host:HTMLElement,book:Book){
  const margin=.35,clear=book.rise+book.depth+.48;
  const width=book.width+margin*2,height=book.rise+book.depth+clear*2;
  const view=svg(host,"svg",{viewBox:[-margin,-book.rise-clear,width,height].join(" "),"aria-hidden":"true"});
  view.style.width=width+"em";
  const nodes=book.items.map(item=>{
    const group=svg(view,"g",{"data-item":item.id,"data-label":item.label});
    for(const m of item.marks)svg(group,"path",{d:book.shapes[m.glyph]!,transform:m.transform,fill:"currentColor","data-mark":m.id});
    return group;
  });
  let previous:ReturnType<typeof sampleExchange>|undefined;
  const counts={samples:0,writes:0,changed:0};
  function paint(packet:Packet,t:number){
    const frame=sampleExchange(packet,t);
    counts.samples++;
    for(const [i,p] of frame.points.entries()){
      const node=nodes[i]!,prior=previous?.points[i];
      const moved=!prior||prior.x!==p.x||prior.y!==p.y;
      const key=i===frame.left||i===frame.right;
      const focus=frame.phase!==0&&frame.phase!==1&&key;
      const emphasis=node.hasAttribute("data-moving")!==focus;
      if(moved){node.setAttribute("transform",`translate(${p.x} ${p.y})`);counts.writes++;}
      if(emphasis){node.toggleAttribute("data-moving",focus);counts.writes++;}
      if(moved||emphasis)counts.changed++;
    }
    previous=frame;
  }
  return {paint,counts};
}
