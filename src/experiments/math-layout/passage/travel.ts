import {projectKpTutorialRebasedCorridor} from "../../../tutorial/kp-tutorial-motion.ts";
import {orders} from "../course/composition.ts";
import {holds,movingAt,smooth,stageAt,type Span} from "./corridor.ts";
import type {Geometry} from "./geometry.ts";
import type {Position} from "./position.ts";
import {LayoutGap} from "../layout-values.ts";

export const leadMs=1350,landMs=440;
const operation=orders.fg.proof.moves.map(m=>m.ms);
const standard={lead:leadMs,land:landMs};
export const duration=operation[0]!+operation[1]!+2*(leadMs+landMs);
export function durationOf(g:Geometry){
  if(g.quiet)return g.quiet.duration;
  const {lead,land}=g.timing??standard;
  return operation[0]!+operation[1]!+2*(lead+land);
}
const clamp=(t:number)=>Math.max(0,Math.min(1,t));
const until=(g:Geometry,i:number)=>i*(operation[0]!+(g.timing?.lead??leadMs)+(g.timing?.land??landMs));

// Keep the two proof operations on their original clocks. Ease the paper
// during the reading holds so its velocity agrees on both sides of each
// boundary, even if the two passages have different lengths.
function readingHold(g:Geometry,i:number,opening:boolean,fraction:number,inverse=false){
  const s=g.spans[i]!;
  if(!s.continuous||fraction<=0||fraction>=1)return clamp(fraction);
  const [first,second]=g.spans;
  const {lead:leadMs,land:landMs}=g.timing??standard;
  const speed=s.edgeRate*(s.finish-s.begin)*s.length/operation[i]!;
  const through=Math.min((1-first!.finish)*first!.length/landMs,second!.begin*second!.length/leadMs);
  const average=opening?s.begin*s.length/leadMs:(1-s.finish)*s.length/landMs;
  const start=(opening?(i===0?0:through):speed)/average;
  const end=(opening?speed:(i===0?through:0))/average;
  // Extreme dwell times can otherwise turn a short cubic hold backwards.
  const at=(t:number)=>smooth(t)+t*(1-t)*((1-t)*Math.min(2,start)-t*Math.min(2,end));
  if(!inverse)return at(fraction);
  // The monotone cubic also defines the exact seek and reverse clock.
  let a=0,b=1;
  for(let n=0;n<42;n++){
    const middle=(a+b)/2;
    if(at(middle)<fraction)a=middle;else b=middle;
  }
  return (a+b)/2;
}

export function atTime(g:Geometry,ms:number):Position{
  if(g.quiet)return g.quiet.atTime(ms);
  const {lead:leadMs,land:landMs}=g.timing??standard;
  const time=Math.max(0,Math.min(durationOf(g),ms));
  const move=time<until(g,1)?0:1;
  const local=time-until(g,move),active=operation[move]!,s=g.spans[move]!;
  const p=clamp((local-leadMs)/active);
  const travel=local<=leadMs?s.begin*readingHold(g,move,true,local/leadMs):
    local>=leadMs+active?s.finish+(1-s.finish)*readingHold(g,move,false,(local-leadMs-active)/landMs):
    movingAt(s,p);
  return {move,travel,progress:p};
}

export function timeOf(g:Geometry,at:Position){
  if(g.quiet)return g.quiet.timeOf(at);
  const {lead:leadMs,land:landMs}=g.timing??standard;
  const {move,travel}=at,s=g.spans[move]!;
  const p=at.progress??stageAt(s,travel).progress;
  return until(g,move)+(travel<=s.begin?leadMs*readingHold(g,move,true,travel/s.begin,true):
    travel>=s.finish?leadMs+operation[move]!+landMs*readingHold(g,move,false,(travel-s.finish)/(1-s.finish),true):
    leadMs+operation[move]!*p);
}
export function dock(stop:number,g?:Geometry):Position{
  if(!Number.isInteger(stop)||stop<0||stop>2)throw new LayoutGap("record","Choose a written state.");
  return stop===2?{move:1,travel:g?.spans[1]?.midpoint??1}:{move:stop,travel:g?.spans[stop]?.origin??0};
}
export function atHeight(g:Geometry,y:number,snap=0):Position{
  const stop=g.centers.findIndex(c=>Math.abs(c-y)<=snap);
  if(stop!==-1)return dock(stop,g);
  const move=y<g.centers[1]!?0:1,s=g.spans[move]!;
  return {move,travel:clamp((y-s.start)/s.length)};
}
export function heightOf(g:Geometry,{move,travel}:Position){
  const s=g.spans[move]!;
  return s.start+s.length*travel;
}

export function resume(g:Geometry,at:Position,delta:number,offset:number):Position{
  // Take over at the released pointer, then recover the reading band over
  // enough travel to keep the mapping monotone even at a viewport edge.
  const s=g.spans[at.move]!;
  const distance=delta-offset*smooth(Math.abs(delta)/Math.max(2*Math.abs(offset),s.length));
  const rawTravel=at.travel+distance/s.length;
  if(rawTravel<=0||rawTravel>=1)return atHeight(g,heightOf(g,at)+distance);
  const rebased=projectKpTutorialRebasedCorridor({corridor:s.corridor,rawTravelAtTakeover:at.travel,
    manualProgress:at.progress??stageAt(s,at.travel).progress,rawTravel});
  return {move:at.move,...rebased};
}

// A hold has no unique inverse in mathematical time. Save its phase and
// local fraction separately so a link survives a different reading measure.
export function writePosition(url:URL,g:Geometry,at:Position,section:string){
  const s=g.spans[at.move]!,{phase,progress}=stageAt(s,at.travel);
  url.hash=section;
  if(s.crossing!=="under")url.searchParams.set("stage",s.crossing);
  else url.searchParams.delete("stage");
  url.searchParams.delete("hold");
  url.searchParams.set("at",String(at.progress??progress));
  if(phase!=="changing"){
    const part=holds(s).find(({a,b})=>at.travel>=a&&at.travel<b);
    url.searchParams.set("hold",part?part.id+"."+String((at.travel-part.a)/(part.b-part.a)):"end");
  }
}
export function fromLink(url:URL,move:number,s:Span):Position|undefined{
  const at=url.searchParams.get("at"),hold=url.searchParams.get("hold");
  if(at===null)return undefined;
  const progress=Number(at);
  if(!at.trim()||!(progress>=0&&progress<=1))return undefined;
  if(hold==="end")return {move,travel:1};
  if(hold!==null){
    const i=hold.indexOf("."),part=holds(s).find(h=>h.id===hold.slice(0,i));
    const fraction=hold.slice(i+1),t=Number(fraction);
    if(i<0||!part||!fraction.trim()||!(t>=0&&t<=1))return undefined;
    return {move,travel:part.a+(part.b-part.a)*t};
  }
  return {move,travel:movingAt(s,progress),progress};
}
