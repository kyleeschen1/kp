import {smooth,type Span} from "./corridor.ts";
import type {Values} from "./tuning.ts";

// A written line owns its place permanently once reached. The working copy
// departs from it, then locks to the next line before ownership changes.
// The two samples at a join must produce exactly the same visible page.
export function manuscript(s:Span,move:number,travel:number,line:number,tune:Values){
  const lit=s.crossing==="lit",quiet=s.crossing==="quiet"||lit;
  const start=quiet?s.enter:0;
  const distance=(travel-start)*s.length;
  const {source,target}=s;
  const reached=travel>=s.midpoint;
  const opening=Math.min(lit?s.clear-s.lead:s.lead,Math.max(1,tune.departure*s.em));
  const separate=smooth(distance/opening);
  const run=quiet?(s.clear-s.lead):s.lead;
  const peel=smooth(distance/Math.max(1,run*tune.split/30));
  const land=lit?0:smooth((travel-s.finish)/(s.midpoint-s.finish));
  const y=source+(line-source)*peel;
  // As the arrow travels the whole gap, the copy eases to its physical
  // center. A quadratic gives unit initial velocity and a stationary end.
  const p=(travel-s.begin)/(1-s.begin);
  const arrival=target-(target-s.start-s.clear)*(1-p)**2;
  return {
    y:lit&&p>=0?arrival:y+(target-y)*land,
    copy:reached?0:separate,
    record:(index:number)=>({
      present:index<=move||index===move+1&&reached,
      emphasis:index===move?1-separate:index===move+1&&reached?1:0
    })
  };
}

// Decorate text runs once. Preserve the authored links, italics, line
// breaking and selectable spaces, even when a sentence wraps on a phone.
export function wordOrder(passage:HTMLElement){
  const cue=passage.querySelector(".cue")!;
  const words:HTMLElement[]=[];
  const walker=document.createTreeWalker(cue,NodeFilter.SHOW_TEXT);
  const nodes:Node[]=[];
  for(let node=walker.nextNode();node;node=walker.nextNode())nodes.push(node);
  for(const node of nodes){
    const pieces=(node.textContent??"").split(/(\s+)/).map(word=>{
      if(!word.trim())return document.createTextNode(word);
      const span=document.createElement("span");
      span.className="spoken";
      span.textContent=word;
      if(!node.parentElement?.closest(".short"))words.push(span);
      return span;
    });
    const fragment=document.createDocumentFragment();
    fragment.append(...pieces);
    node.parentNode!.replaceChild(fragment,node);
  }
  words.forEach((word,i)=>word.style.setProperty("--order",String(i/Math.max(1,words.length-1))));
}
