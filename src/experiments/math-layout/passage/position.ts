import {resolveKpTutorialCorridorTravelForProgress} from "../../../tutorial/kp-tutorial-motion.ts";
import {stageAt,type Span} from "./corridor.ts";
import type {Geometry} from "./geometry.ts";

export type Position={move:number;travel:number;progress?:number};

export function onNewPaper(s:Span,next:Span,travel:number){
  const {phase,progress}=stageAt(s,travel);
  if(phase==="changing"&&progress>0)
    return resolveKpTutorialCorridorTravelForProgress({corridor:next.corridor,progress,preferredTravel:travel});
  const sections=(q:Span)=>[0,q.lead/q.length,q.clear/q.length,q.begin,q.finish,1];
  const old=sections(s),fresh=sections(next);
  const i=old.findIndex(t=>t>travel);
  if(i<=0)return travel;
  const t=(travel-old[i-1]!)/(old[i]!-old[i-1]!);
  return fresh[i-1]!+t*(fresh[i]!-fresh[i-1]!);
}

// Native scrolling rounds to device pixels. Keep the requested pose while
// still at that pixel. Real scroll immediately gives the page authority.
export function pagePosition(){
  let fixed:{pixel:number;at:Position}|undefined;
  function put(g:Geometry,at:Position){
    const s=g.spans[at.move]!;
    window.scrollTo({top:s.start+at.travel*s.length-g.band,behavior:"instant"});
    fixed={pixel:window.scrollY,at};
  }
  return {put,read(g:Geometry,raw:Position){
    if(fixed&&fixed.pixel===window.scrollY)return fixed.at;
    fixed=undefined;
    const s=g.spans[raw.move]!;
    const edge=.51/s.length;
    return {move:raw.move,travel:raw.travel<=edge?0:raw.travel>=1-edge?1:raw.travel};
  }};
}
