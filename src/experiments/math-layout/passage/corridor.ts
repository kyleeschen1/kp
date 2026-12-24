import {projectKpTutorialCorridorTravel,type KpTutorialMotionCorridor} from "../../../tutorial/kp-tutorial-motion.ts";
import {LayoutGap} from "../layout-values.ts";

export type Crossing="under"|"lift"|"flow";
export type Span=ReturnType<typeof span>;

// Distances belong to the paper. The ease and holds inside the operation
// belong to the proof. Rewrapping a sentence must never play part of it.
export function span(start:number,end:number,cueEnd:number,halfHeight:number,band:number,height:number,em:number,lead=0,
  crossing:Crossing="under",below=Math.min(height*.235,lead*.86)){
  const length=end-start,room=end-cueEnd;
  if(![start,end,cueEnd,halfHeight,band,height,em,lead].every(Number.isFinite)||
    !(lead>=0&&cueEnd>start+lead&&room>0&&halfHeight>0&&height>0&&em>0))
    throw new LayoutGap("passage","Measure each statement with its explanation and a positive travel distance.");
  if(crossing==="flow"&&!(below>0&&below<lead&&below<=height-band))
    throw new LayoutGap("passage","Place the lower edge inside the stage before the first sentence.");
  const clear=cueEnd-start;
  const focus=Math.min(room*.22,2.5*em);
  const lifted=crossing==="lift";
  // The foreground handoff starts at the *natural* top of the sentence.
  // The moving ink can grow above or below the baseline without retiming it.
  const enter=crossing==="flow"?(lead-below)/length:0;
  const hold=crossing==="flow"?(length-lead+below)*.15:Math.min(room*(lifted ? .5 : .2),2.7*em);
  // A raised copy can change over the sentence. Its takeoff only needs
  // enough paper to separate it from the printed source.
  const begin=crossing==="flow"?enter+(1-enter)*.245:(lifted?Math.min(clear*.65,3.6*em):clear+focus)/length;
  const finish=1-hold/length;
  const corridor:KpTutorialMotionCorridor={
    startViewportRatio:(band-halfHeight)/height,endViewportRatio:(band-halfHeight-length)/height,
    keyframes:[{travel:0,progress:0},{travel:begin,progress:0},{travel:finish,progress:1},{travel:1,progress:1}]
  };
  return {start,end,length,clear,lead,focus,hold,begin,finish,corridor,em,crossing,enter};
}

// Preserve the original numeric bookmark segments for the behind-text rail.
// Both crossing modes share a landing, but have different departure holds.
export function holds(s:Span){
  const start=s.lead/s.length,end=s.clear/s.length;
  const departure=s.crossing==="flow"?[{id:"approach",a:0,b:s.enter},{id:"read",a:s.enter,b:s.begin}]:
    s.crossing==="lift"?[{id:"lift",a:0,b:s.begin}]:
    [{id:"0",a:0,b:start},{id:"1",a:start,b:end},{id:"2",a:end,b:s.begin}];
  return [...departure,{id:"4",a:s.finish,b:1}];
}

export function smooth(x:number){
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
}

function phaseAt(s:Span,travel:number){
  if(travel===0||travel===1)return "record";
  if(travel>=s.finish)return "hold";
  if(travel>=s.begin)return "changing";
  if(s.crossing==="flow")return travel<s.enter?"approach":"reading";
  if(s.crossing==="lift")return "lift";
  return travel<s.lead/s.length?"yield":travel<=s.clear/s.length?"covered":"reveal";
}

export function stageAt(s:Span,t:number){
  const travel=Math.max(0,Math.min(1,t));
  const progress=projectKpTutorialCorridorTravel(s.corridor,travel);
  const y=s.length*travel,phase=phaseAt(s,travel);
  const visibility=phase==="record"||phase==="covered"?0:
    phase==="yield"?smooth((s.lead-y)/(.54*s.lead)):phase==="reveal"?smooth((y-s.clear)/s.focus):1;
  return {travel,progress,phase,visibility,y:s.start+y};
}
