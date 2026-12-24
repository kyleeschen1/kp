import {span} from "./corridor.ts";

import {quietClock} from "./quiet-clock.ts";
import type {Values} from "./tuning.ts";

export function pageGeometry(root:HTMLElement,records:HTMLElement[],passages:HTMLElement[],stageHost:HTMLElement,stageHeight:number,tune:Values){
  const height=window.innerHeight;
  const top=window.scrollY+root.getBoundingClientRect().top;
  const em=parseFloat(getComputedStyle(root).fontSize);
  const rects=records.map(e=>e.getBoundingClientRect());
  const centers=rects.map(rect=>rect.top+window.scrollY+rect.height/2);
  // Sticky paragraphs change position during travel. Measure their natural
  // end at the head of the space that follows, never their current inset.
  const ends=passages.map(e=>e.querySelector(".travel")!.getBoundingClientRect().top+window.scrollY);
  const cues=passages.map(e=>e.querySelector(".cue")!.getBoundingClientRect().height);
  const largest=Math.max(...cues);
  const stage=root.dataset["stage"];
  const lit=stage==="lit",quiet=stage==="quiet"||lit,tuned=quiet||stage==="prose";
  const crossing=stage==="lit"||stage==="quiet"||stage==="prose"||stage==="feather"||stage==="flow"||stage==="lift"?stage:"under";
  const band=Math.min(height*.77,quiet?top:centers[0]!,tuned?height*tune.band/100:crossing==="flow"||crossing==="feather"?height*.52:Math.max(height*.52,largest+em*4));
  const leads=ends.map((end,i)=>end-cues[i]!-centers[i]!);
  // The live copy changes shape. Use the largest settled box once per
  // layout so its motion cannot shift the edges that control the clock.
  const radius=tuned?stageHeight*parseFloat(getComputedStyle(stageHost).fontSize)/2+tune.clear*em:height*.235;
  const below=Math.min(radius,height*.235,...leads.map(lead=>lead*.86));
  root.style.setProperty("--reading-line",band+"px");
  root.style.setProperty("--stage-bottom",band+below+"px");
  root.style.setProperty("--cue-inset",Math.min(3.2*em,band-largest-2.1*em)+"px");
  // Only the illuminated treatment hands off at the *next* paragraph top.
  // Stay in document coordinates so wrapping changes both intervals together.
  const spans=ends.map((end,i)=>{
    const source=centers[i]!,target=centers[i+1]!;
    const start=quiet&&i===0?source-leads[i]!:lit?source+leads[i]!:source;
    const finish=quiet&&i===ends.length-1?target+(target-end):lit?target+leads[i+1]!:target;
    return span(start,finish,end,rects[i]!.height/2,band,height,em,
      lit&&i>0?0:leads[i]!+(source-start),crossing,below,{source,target});
  });
  return {spans,top,band,centers:lit?[centers[0]!,...spans.map(s=>s.end)]:centers,...(quiet?{quiet:quietClock(spans,tune)}:{}),...(tuned?{timing:{lead:tune.prepare,land:tune.land}}:{})};
}

export type Geometry=ReturnType<typeof pageGeometry>;
