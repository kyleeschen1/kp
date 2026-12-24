import {span} from "./corridor.ts";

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
  const crossing=stage==="prose"||stage==="feather"||stage==="flow"||stage==="lift"?stage:"under";
  const band=Math.min(height*.77,centers[0]!,crossing==="prose"?height*tune.band/100:crossing==="flow"||crossing==="feather"?height*.52:Math.max(height*.52,largest+em*4));
  const leads=ends.map((end,i)=>end-cues[i]!-centers[i]!);
  // The live copy changes shape. Use the largest settled box once per
  // layout so its motion cannot shift the edges that control the clock.
  const radius=crossing==="prose"?stageHeight*parseFloat(getComputedStyle(stageHost).fontSize)/2+tune.clear*em:height*.235;
  const below=Math.min(radius,height*.235,...leads.map(lead=>lead*.86));
  root.style.setProperty("--reading-line",band+"px");
  root.style.setProperty("--stage-bottom",band+below+"px");
  root.style.setProperty("--cue-inset",Math.min(3.2*em,band-largest-2.1*em)+"px");
  const spans=ends.map((end,i)=>span(centers[i]!,centers[i+1]!,end,rects[i]!.height/2,band,height,em,
    leads[i]!,crossing,below));
  return {spans,top,band,centers,...(crossing==="prose"?{timing:{lead:tune.prepare,land:tune.land}}:{})};
}

export type Geometry=ReturnType<typeof pageGeometry>;
