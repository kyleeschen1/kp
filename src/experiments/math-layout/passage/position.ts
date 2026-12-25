import {resolveKpTutorialCorridorTravelForProgress} from "../../../tutorial/kp-tutorial-motion.ts";
import {holds,stageAt,type Span} from "./corridor.ts";
import type {Geometry} from "./geometry.ts";
import {atHeight,heightOf,resume} from "./travel.ts";

export type Position={move:number;travel:number;progress?:number};
const physical=(g:Geometry,y:number)=>g.surface?.physical(y)??y;
const logical=(g:Geometry,y:number)=>g.surface?.logical(y)??y;

// A hand-held pose may be well away from the usual reading line. Save
// that offset independently of mathematical time and of the child's scroll.
export function suspendPose(g:Geometry,at:Position,scroll:number,viewport:number){
  const offset=(heightOf(g,at)-logical(g,scroll)-g.band)/viewport;
  const span=g.spans[at.move]!;
  return (next:Geometry,height:number)=>{
    const fresh=next.spans[at.move]!;
    const travel=span===fresh?at.travel:onNewPaper(span,fresh,at.travel);
    const position={...at,travel};
    return {position,scroll:physical(next,heightOf(next,position)-next.band-offset*height)};
  };
}

export function onNewPaper(s:Span,next:Span,travel:number){
  const {phase,progress}=stageAt(s,travel);
  if(next.fixed?.steps==="continuous")return progress;
  // Expanding an instruction while reading should leave the disclosure
  // under the pointer. During motion the proof's progress takes priority.
  if(s.fixed?.steps==="actions"&&next.fixed?.steps==="actions"&&phase==="reading"&&
      s.fixed.bottom-s.fixed.top!==next.fixed.bottom-next.fixed.top){
    const offset=s.fixed.top-s.start-s.length*travel;
    return Math.max(0,Math.min(next.begin,(next.fixed.top-next.start-offset)/next.length));
  }
  if(phase==="record")return travel===s.origin?next.origin:next.midpoint;
  if(phase==="rest"&&next.crossing!=="quiet"&&next.crossing!=="lit")return travel<s.origin?next.origin:next.midpoint;
  if(phase==="changing")
    return progress===0?next.begin:resolveKpTutorialCorridorTravelForProgress({corridor:next.corridor,progress,preferredTravel:travel});
  const old=holds(s).find(h=>h.a<=travel&&travel<h.b);
  if(!old)return travel;
  const fresh=holds(next).find(h=>h.id===old.id);
  if(!fresh)return phase==="hold"?next.midpoint:travel/s.begin*next.begin;
  return fresh.a+(fresh.b-fresh.a)*(travel-old.a)/(old.b-old.a);
}

// Native scrolling rounds to device pixels. Keep the requested pose while
// still at that pixel. Real scroll immediately gives the page authority.
export function pagePosition(){
  let fixed:{pixel:number;at:Position;offset:number}|undefined;
  let pixel=0;
  const owns=()=>fixed?.pixel===window.scrollY;
  function put(g:Geometry,at:Position,manual=false){
    const y=heightOf(g,at);
    if(!manual)window.scrollTo({top:physical(g,y-g.band),behavior:"instant"});
    pixel=window.scrollY;
    fixed={pixel,at,offset:manual?y-logical(g,pixel)-g.band:0};
  }
  // A record can be an explicit stop or just the nearest endpoint while
  // reading the introduction or exercises. Only anchor the former.
  function reflow(g:Geometry,next:Geometry,at:Position){
    const {move,travel}=at;
    const pinned=owns()?fixed:undefined;
    if(!pinned&&(travel===0||travel===1)&&Math.abs(heightOf(g,at)-g.band-logical(g,window.scrollY))>.51){
      if(g.surface||next.surface)window.scrollTo({top:physical(next,logical(g,window.scrollY)),behavior:"instant"});
      return at;
    }
    const fresh={...at,travel:onNewPaper(g.spans[move]!,next.spans[move]!,travel)};
    if(pinned?.offset){
      window.scrollTo({top:physical(next,heightOf(next,fresh)-next.band-pinned.offset),behavior:"instant"});
      put(next,fresh,true);
    }else put(next,fresh);
    return fresh;
  }
  // The proof can seek a fractional position, while the page actually
  // moves by whole pixels. Absorb only that rounding, never a hand drag.
  function align(g:Geometry,y:number){
    const line=logical(g,pixel)+g.band;
    return Math.abs(y-line)<=.51?line:y;
  }
  return {put,owns,reflow,align,clear:()=>{fixed=undefined;},read(g:Geometry,raw:Position){
    pixel=window.scrollY;
    if(fixed&&fixed.pixel===pixel)return fixed.at;
    if(fixed?.offset){
      const delta=logical(g,pixel)-logical(g,fixed.pixel);
      if(Math.abs(delta)<Math.max(2*Math.abs(fixed.offset),g.spans[fixed.at.move]!.length))
        return resume(g,fixed.at,delta,fixed.offset);
    }
    fixed=undefined;
    if(g.surface)raw=atHeight(g,g.surface.logical(pixel)+g.band);
    const s=g.spans[raw.move]!;
    const edge=.51/s.length;
    // Native anchor jumps round to CSS pixels. Quiet rail stops can be
    // inside a corridor, including the first and last equation centers.
    const stop=[0,s.origin,s.midpoint,1].find(t=>Math.abs(t-raw.travel)<=edge);
    return {move:raw.move,travel:stop??raw.travel};
  }};
}
