import {projectKpTutorialCorridorTravel,resolveKpTutorialCorridorTravelForProgress,
  type KpTutorialMotionCorridor} from "../../../tutorial/kp-tutorial-motion.ts";
import {LayoutGap} from "../layout-values.ts";

export type Crossing="under"|"lift"|"flow"|"feather"|"prose"|"quiet"|"lit";
export type Span=ReturnType<typeof span>;
export const readingBeats={lead:.245,settle:.15};

// Distances belong to the paper. The ease and holds inside the operation
// belong to the proof. Rewrapping a sentence must never play part of it.
export function span(start:number,end:number,cueEnd:number,halfHeight:number,band:number,height:number,em:number,lead=0,
  crossing:Crossing="under",below=Math.min(height*.235,lead*.86),
  stops={source:start,target:end},fixed?:{top:number;bottom:number;railStart:number;railEnd:number;radius?:number;enclosed?:boolean;steps?:"actions"|"continuous";
    scrollWindow?:{readonly from:number;readonly to:number}}){
  const length=end-start,room=end-cueEnd;
  if(![start,end,cueEnd,halfHeight,band,height,em,lead].every(Number.isFinite)||
    !(lead>=0&&cueEnd>start+lead&&room>0&&halfHeight>0&&height>0&&em>0))
    throw new LayoutGap("passage","Measure each statement with its explanation and a positive travel distance.");
  const lit=crossing==="lit",quiet=crossing==="quiet"||lit,prose=crossing==="prose"||quiet,feather=crossing==="feather",continuous=prose||feather||crossing==="flow";
  if(continuous&&!lit&&!(below>0&&below<lead&&below<=height-band))
    throw new LayoutGap("passage","Place the lower edge inside the stage before the first sentence.");
  const clear=cueEnd-start;
  const focus=Math.min(room*.22,2.5*em);
  const lifted=crossing==="lift";
  // The foreground handoff starts at the *natural* top of the sentence.
  // The moving ink can grow above or below the baseline without retiming it.
  // A lit passage lasts until the next sentence. The equation is printed
  // halfway down the gap, independent of the two temporal boundaries.
  const origin=Math.max(0,(stops.source-start)/length),midpoint=lit?1:(stops.target-start)/length;
  if(fixed&&!(lit&&fixed.railStart<fixed.top&&start<=fixed.top&&fixed.top<fixed.bottom&&fixed.bottom<end&&end<=fixed.railEnd))
    throw new LayoutGap("passage","Keep the complete instruction on its own stage interval.");
  // A single fixed line defines the active interval. The surrounding
  // whitespace must leave the equation still before and after the crossing.
  const radius=fixed?.radius;
  if(radius!==undefined&&!(radius>0&&fixed&&start<fixed.top-radius&&fixed.bottom+radius<end))
    throw new LayoutGap("passage","Leave room for the whole instruction to clear the fixed line.");
  if(lit&&!fixed&&!(stops.source<=start+lead&&cueEnd<stops.target&&stops.target<end))
    throw new LayoutGap("passage","Place the landing inside the rail attached to this sentence.");
  if(quiet&&!(origin>=0&&(lit?origin*length<=lead:origin*length<lead)&&midpoint*length>clear&&midpoint<=1))
    throw new LayoutGap("passage","Keep the prose between two equation centers.");
  const enter=quiet?lead/length:continuous?(lead-below)/length:0;
  // In a tight layout the landing must fit *after* the wrapped sentence.
  // The long layout has room to keep the original share of the whole beat.
  const compact=continuous?smooth((11-room/em)/5):0;
  if(prose&&!quiet&&room<=below)throw new LayoutGap("passage","Leave room to demonstrate after the sentence clears.");
  const actions=fixed?.steps==="actions",unbroken=fixed?.steps==="continuous";
  // Keep the proof's own trajectory. Only its available scroll distance
  // changes. A wrapped explanation must clear the baseline before the split.
  const ready=Math.max(.35,(clear+Math.min(em,room*.2))/length);
  // Begin once the last line has passed the math. Reserve the middle
  // of the enclosing rail for a fully settled, inspectable result.
  const afterText=fixed?.enclosed?Math.min(room*.4,below):0;
  const hold=fixed?.enclosed?(room-afterText)*.14:unbroken?0:actions?Math.min(.25,(1-ready)*.4)*length:fixed&&radius?end-fixed.bottom-radius:lit?0:quiet?end-stops.target+(stops.target-cueEnd)*.13:prose?(room-below)*.12:continuous?(length-lead+below)*readingBeats.settle*(1-compact)+room*.18*compact:
    Math.min(room*(lifted ? .5 : .2),2.7*em);
  // A raised copy can change over the sentence. Its takeoff only needs
  // enough paper to separate it from the printed source.
  // In front, the first change starts on the first line of type. Measure
  // from its natural top so wraps and independent lengths keep that contact.
  const begin=fixed?.enclosed?(clear+afterText)/length:unbroken?0:actions?ready:fixed&&radius?(fixed.top-radius-start)/length:quiet?clear/length:prose?(clear+below)/length:feather?(lead+Math.min((clear-lead)/2,.55*em))/length:
    continuous?enter+(1-enter)*readingBeats.lead:(lifted?Math.min(clear*.65,3.6*em):clear+focus)/length;
  const finish=1-hold/length;
  // Pass the words as the second copy rises. Sample once at layout so
  // autoplay, manual travel and links all use the same invertible curve.
  // Both ends retain the same linear slope for the adjacent reading holds.
  // A short approach can feed a long operation. Bound its end slope
  // so the cubic reading holds stay monotone, including on reverse.
  const edgeRate=quiet?1:prose ? .55 : feather?Math.min(.5,2*Math.min(begin,1-finish)/(finish-begin)):1-.7*compact;
  const range=fixed?.scrollWindow;
  if(range&&!(fixed.enclosed&&0<=range.from&&range.from<range.to&&range.to<=1))
    throw new LayoutGap("passage","Use an increasing inspection interval inside the enclosing move.");
  const steps=range?64:quiet?1:prose||feather||compact?40:1;
  const middle=Array.from({length:steps-1},(_,i)=>{
    const progress=(i+1)/steps;
    const pass=prose?smooth((progress-.06)/.46):feather?smooth((progress-.36)/.54):smooth((progress-.125)/.475);
    // Allocate 18% of the same paper to the event. The linear remainder
    // keeps a unique inverse even outside the chosen window.
    const part=range?
      .82*progress+.18*smooth((progress-range.from)/(range.to-range.from)):
      edgeRate*progress+(1-edgeRate)*pass;
    return {progress,travel:begin+(finish-begin)*part};
  });
  const anchor=band-halfHeight+(stops.source-start);
  const corridor:KpTutorialMotionCorridor={
    startViewportRatio:anchor/height,endViewportRatio:(anchor-length)/height,
    keyframes:[...(begin===0?[]:[{travel:0,progress:0}]),{travel:begin,progress:0},...middle,{travel:finish,progress:1},...(finish===1?[]:[{travel:1,progress:1}])]
  };
  return {start,end,fixed,source:stops.source,target:stops.target,origin,midpoint,length,clear,lead,focus,hold,begin,finish,corridor,em,crossing,enter,below,edgeRate,compact,continuous};
}

export function movingAt(s:Span,progress:number){
  return resolveKpTutorialCorridorTravelForProgress({corridor:s.corridor,progress,preferredTravel:s.begin});
}

// Preserve the original numeric bookmark segments for the behind-text rail.
// Both crossing modes share a landing, but have different departure holds.
export function holds(s:Span){
  const start=s.lead/s.length,end=s.clear/s.length;
  if(s.crossing==="quiet"||s.crossing==="lit")return [
    {id:"intro",a:0,b:s.origin},{id:"approach",a:s.origin,b:s.enter},
    {id:"read",a:s.enter,b:s.begin},{id:"4",a:s.finish,b:s.midpoint},
    {id:"after",a:s.midpoint,b:1}
  ].filter(h=>h.b>h.a);
  const departure=s.continuous?[{id:"approach",a:0,b:s.enter},{id:"read",a:s.enter,b:s.begin}]:
    s.crossing==="lift"?[{id:"lift",a:0,b:s.begin}]:
    [{id:"0",a:0,b:start},{id:"1",a:start,b:end},{id:"2",a:end,b:s.begin}];
  return [...departure,{id:"4",a:s.finish,b:1}];
}

export function smooth(x:number){
  const t=Math.max(0,Math.min(1,x));
  return t*t*(3-2*t);
}

function phaseAt(s:Span,travel:number){
  if(s.crossing==="lit"&&s.enter===0&&travel===0)return "reading";
  if(s.crossing==="quiet"||s.crossing==="lit"){
    if(travel===s.origin||travel===s.midpoint)return "record";
    if(travel<s.origin||travel>s.midpoint)return "rest";
  }
  if(travel===0||travel===1)return "record";
  if(travel>=s.finish)return "hold";
  if(travel>=s.begin)return "changing";
  if(s.continuous)return travel<s.enter?"approach":"reading";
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
