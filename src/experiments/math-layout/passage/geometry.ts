import {span} from "./corridor.ts";
import {compactMode,resistance} from "./compact-scroll.ts";
import {scrollWindows} from "./working.ts";

import {quietClock} from "./quiet-clock.ts";
import type {Values} from "./tuning.ts";

export function pageGeometry(root:HTMLElement,records:HTMLElement[],passages:HTMLElement[],stageHost:HTMLElement,stageHeight:number,tune:Values,shift=0){
  const height=window.innerHeight;
  const scroll=window.scrollY-shift;
  const mode=compactMode(root.dataset["scroll"]);
  const top=scroll+root.getBoundingClientRect().top;
  const em=parseFloat(getComputedStyle(root).fontSize);
  const rects=records.map(e=>e.getBoundingClientRect());
  const centers=rects.map(rect=>rect.top+scroll+rect.height/2);
  // Sticky paragraphs change position during travel. Measure their natural
  // end at the head of the space that follows, never their current inset.
  const ends=passages.map(e=>e.querySelector(".travel")!.getBoundingClientRect().top+scroll);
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
  const plane=root.dataset["plane"];
  // Keep reading cues independent of the physical rail. In read-ahead
  // mode the next instruction takes focus while it is still below the ink.
  const advance=plane==="anticipate"?Math.min(radius+tune.preview*em*.72,height*.2,...leads.map(n=>n*.8)):0;
  const starts=ends.map((end,i)=>end-cues[i]!);
  const triggers=starts.map(y=>y-advance);
  const spans=ends.map((end,i)=>{
    const source=centers[i]!,target=centers[i+1]!;
    if(root.hasAttribute("data-enclosed")){
      // The prose owns the rail below it. The retained stage and the
      // document clock keep running even where neither rail is painted.
      const tail=mode?Math.min(rects[i+1]!.height/2,radius+em):target-end;
      const scrollWindow=mode==="hybrid"&&root.dataset["timing"]==="moves"?scrollWindows[i]:undefined;
      const fixed={enclosed:true,top:starts[i]!,bottom:end,...(scrollWindow?{scrollWindow}:{}),
        railStart:ends[i-1]??top,railEnd:starts[i+1]??target+tail};
      return span(source,target,end,rects[i]!.height/2,band,height,em,0,"lit",radius,{source,target},fixed);
    }
    if(plane==="line"){
      // The three invisible record boxes have the same reserved height,
      // including the split's excursion. Their centers bracket each move.
      const mode=root.dataset["steps"];
      const steps=mode==="contact"?{}:mode==="continuous"?{steps:"continuous" as const}:{steps:"actions" as const};
      const fixed={...steps,top:starts[i]!,bottom:end,railStart:source,railEnd:target,radius:rects[0]!.height/2};
      return span(source,target,end,rects[i]!.height/2,band,height,em,0,"lit",below,{source,target},fixed);
    }
    if(plane){
      const start=i===0?source:triggers[i]!;
      const finish=triggers[i+1]??target;
      const fixed={top:starts[i]!,bottom:end,railStart:ends[i-1]??top,railEnd:starts[i+1]??target+(target-end)};
      return span(start,finish,advance?fixed.top:end,rects[i]!.height/2,band,height,em,
        triggers[i]!-start,"lit",below,{source,target},fixed);
    }
    const start=quiet&&i===0?source-leads[i]!:lit?source+leads[i]!:source;
    const finish=quiet&&i===ends.length-1?target+(target-end):lit?target+leads[i+1]!:target;
    return span(start,finish,end,rects[i]!.height/2,band,height,em,
      lit&&i>0?0:leads[i]!+(source-start),crossing,below,{source,target});
  });
  return {spans,top,band,centers:lit?[centers[0]!,...spans.map(s=>s.end)]:centers,
    ...(mode?{mode}:{}),...(mode==="resistance"?{surface:resistance(spans,band)}:{}),
    ...(quiet?{quiet:quietClock(spans,tune)}:{}),...(tuned?{timing:{lead:tune.prepare,land:tune.land}}:{})};
}

export type Geometry=ReturnType<typeof pageGeometry>;
