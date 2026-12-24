import test from "node:test";
import assert from "node:assert/strict";
import {span,stageAt,type Crossing} from "../src/experiments/math-layout/passage/corridor.ts";
import {onNewPaper,suspendPose} from "../src/experiments/math-layout/passage/position.ts";
import {duration,timeOf,atTime,heightOf,atHeight,resume,writePosition,fromLink} from "../src/experiments/math-layout/passage/travel.ts";

function page(width:number,crossing:Crossing="under"){
  const band=400,top=340,centers=[380,700+width,1020+width*2];
  const spans=centers.slice(0,2).map((start,i)=>span(start,centers[i+1]!,start+300,40,band,800,20,80,crossing));
  return {top,band,centers,spans};
}
test("reading distance moves the handoff without retiming either operation",()=>{
  for(const g of [page(200),page(750),page(200,"lift"),page(750,"lift")]){
    for(let ms=0;ms<=duration;ms+=5){
      const at=atTime(g,ms);
      assert.ok(Math.abs(timeOf(g,at)-ms)<1e-8);
      assert.ok(Math.abs(timeOf(g,atHeight(g,heightOf(g,at)))-ms)<1e-8);
    }
    for(const [i,s] of g.spans.entries()){
      const time=(n:number)=>timeOf(g,{move:i,travel:n});
      assert.ok(Math.abs(time(s.finish)-time(s.begin)-(i===0?2400:1350))<1e-10);
    }
  }
});
test("a manual release rebases at the pointer and native scroll resumes monotonically in either direction",()=>{
  const g=page(500);
  for(const offset of [-390,0,350])for(const ms of [500,2100,4080,6100]){
    const at=atTime(g,ms);
    let prior=-1;
    for(let delta=-1000;delta<=1000;delta++){
      const next=resume(g,at,delta,offset);
      const time=timeOf(g,next);
      assert.ok(time>=prior-1e-8);
      if(!delta)assert.ok(Math.abs(time-ms)<1e-8);
      prior=time;
    }
  }
});
for(const crossing of ["under","lift"] as const)test("deep links keep holds and motion distinct at another length · "+crossing,()=>{
  const small=page(200,crossing),wide=page(780,crossing);
  for(let ms=0;ms<=duration;ms+=7){
    const at=atTime(small,ms);
    const url=new URL("https://example.invalid");
    writePosition(url,small,at,"section");
    assert.equal(url.searchParams.get("stage")??"under",crossing);
    const restored=fromLink(url,at.move,wide.spans[at.move]!)!;
    for(const [i,p] of [[small,at],[wide,restored]] as const){
      const actual=stageAt(i.spans[p.move]!,p.travel);
      assert.ok(Math.abs(actual.progress-at.progress!)<1e-10);
      assert.ok(Math.abs(actual.visibility-stageAt(small.spans[at.move]!,at.travel).visibility)<1e-10);
    }
  }
  assert.equal(fromLink(new URL("https://example.invalid/?at=NaN"),1,wide.spans[1]!),undefined);
  assert.equal(fromLink(new URL("https://example.invalid/?at=0&hold=lift."),1,wide.spans[1]!),undefined);
});
test("a raised equation changes continuously over the sentence and switches views at the same instant",()=>{
  const lift=page(200,"lift").spans[0]!,under=page(780).spans[0]!;
  assert.ok(lift.begin<lift.lead/lift.length&&lift.finish>lift.clear/lift.length);
  for(const [src,dst] of [[lift,under],[under,lift]] as const){
    let previous=0;
    for(let i=0;i<=1000;i++){
      const t=i/1000,travel=onNewPaper(src,dst,t);
      assert.ok(travel>=previous);
      assert.ok(Math.abs(onNewPaper(dst,src,travel)-t)<1e-10);
      assert.ok(Math.abs(stageAt(dst,travel).progress-stageAt(src,t).progress)<1e-10);
      assert.equal(stageAt(lift,t).visibility,t>0&&t<1?1:0);
      previous=travel;
    }
  }
});
test("a suspended question retains its manual offset independently of the operation and viewport size",()=>{
  const a=page(280),b=page(950);
  for(const offset of [-115,0,190])for(let t=0;t<duration;t+=9){
    const current=atTime(a,t);
    const top=heightOf(a,current)-a.band-offset;
    const resume=suspendPose(a,current,top,900);
    assert.deepEqual(resume(a,900).position,current);
    assert.ok(Math.abs(resume(a,900).scroll-top)<1e-8);
    const next=resume(b,675);
    assert.equal(next.position.progress,current.progress);
    assert.ok(Math.abs(heightOf(b,next.position)-next.scroll-b.band-offset*.75)<1e-8);
    assert.ok(Math.abs(timeOf(b,next.position)-t)<1e-8);
  }
});
