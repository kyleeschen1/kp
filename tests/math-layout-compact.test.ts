import test from "node:test";
import assert from "node:assert/strict";
import {compactMode,resistance,scrollMotion} from "../src/experiments/math-layout/passage/compact-scroll.ts";
import {span,movingAt,stageAt} from "../src/experiments/math-layout/passage/corridor.ts";

const spans=[0,1].map(i=>{
  const start=540+i*195,end=start+195;
  return span(start,end,start+115,55,400,800,20,0,"lit",21,{source:start,target:end},
    {enclosed:true,top:start+80,bottom:start+115,railStart:start-60,railEnd:end+40});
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
