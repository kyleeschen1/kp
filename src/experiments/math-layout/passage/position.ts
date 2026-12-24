import {resolveKpTutorialCorridorTravelForProgress} from "../../../tutorial/kp-tutorial-motion.ts";
import {stageAt,type Span} from "./corridor.ts";
import type {Geometry} from "./geometry.ts";
import {heightOf,resume} from "./travel.ts";

export type Position={move:number;travel:number;progress?:number};

// A hand-held pose may be well away from the usual reading line. Save
// that offset independently of mathematical time and of the child's scroll.
export function suspendPose(g:Geometry,at:Position,scroll:number,viewport:number){
  const offset=(heightOf(g,at)-scroll-g.band)/viewport;
  const span=g.spans[at.move]!;
  return (next:Geometry,height:number)=>{
    const fresh=next.spans[at.move]!;
    const travel=span===fresh?at.travel:onNewPaper(span,fresh,at.travel);
    const position={...at,travel};
    return {position,scroll:heightOf(next,position)-next.band-offset*height};
  };
}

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
  let fixed:{pixel:number;at:Position;offset:number}|undefined;
  function put(g:Geometry,at:Position,manual=false){
    const y=heightOf(g,at);
    if(!manual)window.scrollTo({top:y-g.band,behavior:"instant"});
    fixed={pixel:window.scrollY,at,offset:manual?y-window.scrollY-g.band:0};
  }
  return {put,owns:()=>fixed?.pixel===window.scrollY,clear:()=>{fixed=undefined;},read(g:Geometry,raw:Position){
    if(fixed&&fixed.pixel===window.scrollY)return fixed.at;
    if(fixed?.offset){
      const delta=window.scrollY-fixed.pixel;
      if(Math.abs(delta)<Math.max(2*Math.abs(fixed.offset),g.spans[fixed.at.move]!.length))
        return resume(g,fixed.at,delta,fixed.offset);
    }
    fixed=undefined;
    const s=g.spans[raw.move]!;
    const edge=.51/s.length;
    return {move:raw.move,travel:raw.travel<=edge?0:raw.travel>=1-edge?1:raw.travel};
  }};
}
