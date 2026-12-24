import {smooth,type Span} from "./corridor.ts";
import type {Values} from "./tuning.ts";

// A written line owns its place permanently once reached. The working copy
// departs from it, then locks to the next line before ownership changes.
// The two samples at a join must produce exactly the same visible page.
export function manuscript(s:Span,move:number,travel:number,line:number,tune:Values){
  const quiet=s.crossing==="quiet";
  const start=quiet?s.enter:0;
  const distance=(travel-start)*s.length;
  const source=s.start+s.origin*s.length,target=s.start+s.midpoint*s.length;
  const reached=travel>=s.midpoint;
  const opening=Math.min(s.lead,Math.max(1,tune.departure*s.em));
  const separate=smooth(distance/opening);
  const run=quiet?(s.clear-s.lead):s.lead;
  const peel=smooth(distance/Math.max(1,run*tune.split/30));
  const land=smooth((travel-s.finish)/(s.midpoint-s.finish));
  const y=source+(line-source)*peel;
  return {
    y:y+(target-y)*land,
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
      words.push(span);
      return span;
    });
    const fragment=document.createDocumentFragment();
    fragment.append(...pieces);
    node.parentNode!.replaceChild(fragment,node);
  }
  words.forEach((word,i)=>word.style.setProperty("--order",String(i/Math.max(1,words.length-1))));
}
