import {projectKpTutorialCorridorTravel,type KpTutorialMotionCorridor} from "../../../tutorial/kp-tutorial-motion.ts";
import {LayoutGap} from "../layout-values.ts";

export type Span=ReturnType<typeof span>;

// Distances belong to the paper. The ease and holds inside the operation
// belong to the proof. Rewrapping a sentence must never play part of it.
export function span(start:number,end:number,cueEnd:number,halfHeight:number,band:number,height:number,em:number,lead=0){
  const length=end-start,room=end-cueEnd;
  if(![start,end,cueEnd,halfHeight,band,height,em,lead].every(Number.isFinite)||
    !(lead>=0&&cueEnd>start+lead&&room>0&&halfHeight>0&&height>0&&em>0))
    throw new LayoutGap("passage","Measure each statement with its explanation and a positive travel distance.");
  const clear=cueEnd-start;
  const focus=Math.min(room*.22,2.5*em);
  const hold=Math.min(room*.2,2.7*em);
  const begin=(clear+focus)/length,finish=1-hold/length;
  const corridor:KpTutorialMotionCorridor={
    startViewportRatio:(band-halfHeight)/height,endViewportRatio:(band-halfHeight-length)/height,
    keyframes:[{travel:0,progress:0},{travel:begin,progress:0},{travel:finish,progress:1},{travel:1,progress:1}]
  };
  return {start,end,length,clear,lead,focus,hold,begin,finish,corridor,em};
}

export function smooth(x:number){
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
}

export function stageAt(s:Span,t:number){
  const travel=Math.max(0,Math.min(1,t));
  const progress=projectKpTutorialCorridorTravel(s.corridor,travel);
  const y=s.length*travel;
  const phase=travel===0||travel===1?"record":travel<s.lead/s.length?"yield":travel<=s.clear/s.length?"covered":travel<s.begin?"reveal":
    travel<s.finish?"changing":"hold";
  const visibility=phase==="record"?0:phase==="yield"?smooth((s.lead-y)/(.54*s.lead)):smooth((y-s.clear)/s.focus);
  return {travel,progress,phase,visibility,y:s.start+y};
}
