import test from "node:test";
import assert from "node:assert/strict";
import {compactMode,resistance,scrollMotion,hybridResponse,inertiaChoices} from "../src/experiments/math-layout/passage/compact-scroll.ts";
import {span,movingAt,stageAt} from "../src/experiments/math-layout/passage/corridor.ts";
import {quietClock} from "../src/experiments/math-layout/passage/quiet-clock.ts";
import {scrollWindows} from "../src/experiments/math-layout/passage/working.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

function example(i:number,scrollWindow?:{from:number;to:number}){
  const start=540+i*195,end=start+195;
  return span(start,end,start+115,55,400,800,20,0,"lit",21,{source:start,target:end},
    {enclosed:true,top:start+80,bottom:start+115,railStart:start-60,railEnd:end+40,...(scrollWindow?{scrollWindow}:{})});
}
const spans=[example(0),example(1)];

test("move timing spends more of each rail on its event, preserving seeks and the authored playback clock",()=>{
  const timed=scrollWindows.map((range,i)=>example(i,range));
  timed.forEach((s,i)=>{
    const {from,to}=scrollWindows[i]!;
    assert.ok((movingAt(s,to)-movingAt(s,from))/(s.finish-s.begin)>to-from);
    let last=0;
    for(let k=0;k<=400;k++){
      const travel=movingAt(s,k/400);
      assert.ok(travel>last);
      assert.ok(Math.abs(stageAt(s,travel).progress-k/400)<1e-9);
      last=travel;
    }
  });
  const tune={restMs:1200,prepare:1350,land:440};
  const uniform=quietClock(spans,tune),moves=quietClock(timed,tune);
  assert.equal(uniform.duration,moves.duration);
  for(let t=0;t<=moves.duration;t+=5){
    const a=uniform.atTime(t),b=moves.atTime(t);
    assert.equal(a.move,b.move);
    assert.ok(Math.abs(a.progress!-b.progress!)<1e-9);
    assert.ok(Math.abs(moves.timeOf(b)-t)<1e-6);
  }
  for(const [from,to] of [[.4,.4],[.7,.1],[-1,.5],[0,1.1],[0,NaN]] as const)
    assert.throws(()=>example(0,{from,to}),LayoutGap);
});

function scrub(inertia="55",response="adaptive"){
  const motion=scrollMotion(),s=spans[0]!;
  return (progress:number,now:number)=>{
    const travel=movingAt(s,progress);
    const {pose}=motion.sample("hybrid",spans,{move:0,travel,progress},s.start+travel*s.length,
      now,()=>1000,hybridResponse(inertia,response));
    return pose?.progress??progress;
  };
}

test("fixed inertia follows each time constant, adaptive response stays closer on fine input",()=>{
  assert.deepEqual(hybridResponse("0","unknown"),{inertia:55,adaptive:true});
  for(const inertia of inertiaChoices){
    const read=scrub(String(inertia),"fixed");
    read(0,0);
    assert.equal(read(.6,1000),0);
    assert.ok(Math.abs(read(.6,1000+inertia)-.6*(1-Math.exp(-1)))<1e-9);
  }
  const fine=scrub(),coarse=scrub();
  fine(0,0);coarse(0,0);
  assert.ok(fine(.01,1000)/.01>coarse(.8,1000)/.8);
  // Fixed is the original exponential response even during a reversal.
  const fixed=scrub("55","fixed");
  fixed(0,0);fixed(.8,1000);
  assert.ok(Math.abs(fixed(.7,1055)-.7*(1-Math.exp(-1)))<1e-9);
});

test("reversal cancels residual forward travel even when the scroll target is ahead of the ink",()=>{
  const read=scrub();
  read(0,0);
  const lagged=read(.8,1016);
  assert.ok(lagged>0&&lagged<.7);
  assert.equal(read(.7,1032),lagged);
  assert.equal(read(.6,1048),lagged);
  assert.ok(read(.01,1064)<lagged);
  assert.equal(read(.01,2200),.01);
  const stopped=read(.9,2300);
  assert.equal(read(.8,2316),stopped);
  assert.equal(read(.8,3500),.8);
});

test("the native scroll surface is continuous, reversible and only slows inside changes",()=>{
  const map=resistance(spans,400);
  let previous=-1;
  for(let y=0;y<1200;y+=.25){
    const pixel=map.physical(y);
    assert.ok(pixel>previous);
    assert.ok(Math.abs(map.logical(pixel)-y)<1e-6);
    assert.ok(Math.abs(map.physical(map.logical(y))-y)<1e-6);
    previous=pixel;
  }
  for(const s of spans){
    const start=s.start-400;
    assert.equal(map.physical(start+50)-map.physical(start),50);
    const mid=start+movingAt(s,.5)*s.length;
    assert.ok(Math.abs(map.physical(mid+.01)-map.physical(mid)-.04)<1e-6);
  }
  assert.equal(map.physical(900),900+map.extra);
  assert.equal(compactMode("unknown"),undefined);
});

for(const mode of ["native","hybrid"] as const)test(mode+" never queues a skipped move and pauses on visible ink",()=>{
  const motion=scrollMotion();
  const sample=(move:number,fraction:number,now:number)=>{
    const s=spans[move]!,travel=movingAt(s,fraction);
    const {pose,pending}=motion.sample(mode,spans,{move,travel},s.start+travel*s.length,now,()=>1000);
    if(pose)assert.ok(Math.abs(stageAt(spans[pose.move]!,pose.travel).progress-pose.progress)<1e-9);
    return {value:pose?pose.move+pose.progress:move+fraction,pending};
  };
  assert.equal(sample(0,0,0).pending,false);
  assert.deepEqual(sample(0,.6,5000),{value:0,pending:true});
  const mid=sample(0,.6,5100);
  assert.ok(mid.value>0&&mid.value<.6&&mid.pending);
  if(mode==="native")assert.equal(mid.value,.1);
  const reverse=sample(0,.05,5120);
  assert.ok(reverse.value<mid.value);
  motion.pause();
  assert.deepEqual(sample(0,.05,5300),{value:reverse.value,pending:false});
  assert.deepEqual(sample(1,.5,5310),{value:1.5,pending:false});
  sample(1,.8,5320);
  assert.deepEqual(sample(1,.8,7000),{value:mode==="native"?2:1.8,pending:false});
  motion.reset();
  assert.equal(sample(0,.45,7100).pending,false);
});
