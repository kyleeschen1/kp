import {movingAt,smooth,stageAt,type Span} from "./corridor.ts";
import type {Position} from "./position.ts";

export function compactMode(value:string|undefined){
  return value==="native"||value==="hybrid"||value==="resistance"?value:undefined;
}

export const inertiaChoices=[35,55,85,120] as const;
export type HybridResponse={inertia:typeof inertiaChoices[number];adaptive:boolean};
export function hybridResponse(inertia:string,response:string):HybridResponse{
  return {inertia:inertiaChoices.find(ms=>String(ms)===inertia)??55,adaptive:response!=="fixed"};
}

// Only actual scroll samples establish velocity. The settling frames
// must keep the same time constant after the last wheel tick.
function responseTime(config:HybridResponse,delta:number,ms:number,em:number){
  if(!config.adaptive)return config.inertia;
  const speed=Math.abs(delta)*1000/(em*(ms>0&&ms<80?ms:1000/60));
  return config.inertia*(.45+.85*smooth((speed-2)/26));
}

// The browser still owns inertia, the scrollbar and overscroll. Only the
// two ink changes consume extra scroll pixels. The slope returns to 1 at
// either end so the surrounding prose has its usual speed.
export function resistance(spans:readonly Span[],band:number){
  let extra=0;
  const pieces=spans.map(s=>{
    const start=s.start+s.begin*s.length-band;
    const width=(s.finish-s.begin)*s.length;
    // smooth() has peak slope 1.5. Two extra widths give a 1:4
    // paper-to-scroll ratio in the middle, with no discontinuous edge.
    const added=Math.min(9*s.em,2*width);
    const offset=extra;
    extra+=added;
    return {start,width,added,offset};
  });
  function physical(y:number){
    let pixel=y;
    for(const p of pieces)pixel+=p.added*smooth((y-p.start)/p.width);
    return pixel;
  }
  function logical(pixel:number){
    for(const {start,width,added,offset} of pieces){
      const delta=pixel-start-offset;
      if(delta<=0)return pixel-offset;
      if(delta>=width+added)continue;
      let low=0,high=1;
      for(let i=0;i<28;i++){
        const f=(low+high)/2;
        if(width*f+added*smooth(f)<delta)low=f;else high=f;
      }
      return start+width*(low+high)/2;
    }
    return pixel-extra;
  }
  return {extra,physical,logical};
}

// Scroll always places the paper. The displayed proof can have a shorter
// catch-up clock, or play the author's move after the instruction clears.
// Explicit seeks, entry from a link and skips never replay an earlier move.
export function scrollMotion(){
  let previous:{y:number;time:number;value:number;goal:number}|undefined;
  let inputTime=0,tau=55,direction=0;
  let blockedUntil=0;
  function seed(y:number,time:number,value:number){
    previous={y,time,value,goal:value};
    direction=0;
    blockedUntil=0;
    inputTime=time;
  }
  return {
    reset(){previous=undefined;},
    pause(){if(previous)seed(previous.y,previous.time,previous.value);},
    seed(y:number,time:number,at:Position){
      seed(y,time,at.move+(at.progress??0));
    },
    sample(mode:"native"|"hybrid",spans:readonly Span[],at:Position,y:number,now:number,
      duration:(move:number)=>number,response:HybridResponse={inertia:55,adaptive:false}){
      const s=spans[at.move]!;
      const exact=at.move+(at.progress??stageAt(s,at.travel).progress);
      const last=previous;
      const snap=()=>{
        seed(y,now,exact);
        return {pose:undefined,pending:false};
      };
      if(!last||Math.abs(y-last.y)>s.em*6)return snap();
      const delta=y-last.y;
      let goal=delta===0?last.goal:exact;
      if(mode==="native"){
        // A normal wheel tick can carry past the landing. Keep playing
        // until the following instruction actually approaches the stage.
        const i=spans.findIndex((span,index)=>{
          const next=spans[index+1]?.fixed?.top;
          const low=span.start+span.begin*span.length;
          const high=next===undefined?span.end+span.em:next-span.em;
          return y>=low&&y<=high;
        });
        if(i<0)return snap();
        const span=spans[i]!;
        const finish=span.start+span.finish*span.length;
        if(delta<0&&y>finish&&last.value>=i+1)return snap();
        goal=delta===0?last.goal:delta>0?i+1:i;
        if(last.value<i||last.value>i+1)return snap();
      }else if(Math.abs(goal-last.value)>1)return snap();
      const difference=goal-last.value;
      if(mode==="hybrid"&&delta!==0){
        const sign=Math.sign(delta);
        const reversed=direction!==0&&direction!==sign;
        tau=responseTime(response,delta,now-inputTime,s.em);
        if(reversed&&response.adaptive)tau=Math.min(tau,22);
        direction=sign;
        inputTime=now;
        // A reversal can start while the pointer is still ahead of the
        // ink. Cancel forward momentum until it catches up. If the hand
        // stops there, converge to the precise stationary scroll target.
        blockedUntil=response.adaptive&&sign*difference<0?now+50:0;
      }
      if(!difference)return result(goal,false);
      if(now<blockedUntil)return result(last.value,true);
      const move=Math.min(spans.length-1,Math.floor(Math.min(goal,last.value)));
      const dt=Math.max(0,now-Math.max(last.time,blockedUntil));
      // An idle interval before the first wheel event is not playback.
      const elapsed=last.value!==last.goal?dt:mode==="hybrid"&&response.adaptive?Math.min(dt,1000/60):0;
      const step=mode==="native"?elapsed/duration(move):
        Math.abs(difference)*(1-Math.exp(-elapsed/tau));
      if(step>=Math.abs(difference)-.0005)return result(goal,false);
      return result(last.value+Math.sign(difference)*step,true);

      function result(value:number,pending:boolean){
        previous={y,time:now,value,goal};
        if(value===exact)return {pose:undefined,pending};
        // The shared endpoint belongs to the operation being read. A
        // bookmark there should not jump to the next instruction's exit.
        const move=value>=at.move&&value<=at.move+1?at.move:Math.floor(value);
        const progress=value-move;
        return {pose:{move,progress,travel:movingAt(spans[move]!,progress)},pending};
      }
    }
  };
}
