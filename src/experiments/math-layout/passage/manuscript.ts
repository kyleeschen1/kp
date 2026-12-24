import {smooth,type Span} from "./corridor.ts";
import type {Values} from "./tuning.ts";

// A written line owns its place permanently once reached. The working copy
// departs from it, then locks to the next line before ownership changes.
// The two samples at a join must produce exactly the same visible page.
export function manuscript(s:Span,move:number,travel:number,line:number,tune:Values){
  const distance=travel*s.length;
  const opening=Math.min(s.lead,Math.max(1,tune.departure*s.em));
  const separate=smooth(distance/opening);
  const peel=smooth(distance/Math.max(1,s.lead*tune.split/30));
  const land=smooth((travel-s.finish)/(1-s.finish));
  const y=s.start+(line-s.start)*peel;
  return {
    y:y+(s.end-y)*land,
    copy:travel===1?0:separate,
    record:(index:number)=>({
      present:index<=move||index===move+1&&travel===1,
      emphasis:index===move?1-separate:index===move+1&&travel===1?1:0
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
