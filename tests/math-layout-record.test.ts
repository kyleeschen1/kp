import test from "node:test";
import assert from "node:assert/strict";
import {workingPlan} from "../src/experiments/math-layout/passage/working.ts";
import {stageAt,span} from "../src/experiments/math-layout/passage/corridor.ts";
import {onNewPaper} from "../src/experiments/math-layout/passage/position.ts";
import {ink} from "../src/experiments/math-layout/face/box.ts";

const work=workingPlan();

test("the working equation changes names only at compatible ink and lands on every written coordinate",()=>{
  for(const [i,state] of work.states.entries()){
    const marks=work.sample(i/2);
    assert.equal(marks.length,state.marks.size);
    for(const m of marks){
      const {mark}=state.marks.get(m.key)!;
      assert.deepEqual([m.x,m.y,m.sx,m.sy,m.opacity],[mark.x,mark.y,mark.size,mark.size,1]);
    }
  }
  const earlier=work.sample(.3);
  work.sample(.77);
  assert.deepEqual(work.sample(.3),earlier);
  assert.throws(()=>work.sample(NaN));
});

test("the two full-size inputs stay legible while both calls admit the same replacement",()=>{
  for(let n=0;n<=600;n++){
    const t=n/600,live=work.sample(t).filter(m=>m.opacity>0);
    assert.equal(new Set(live.map(m=>m.key)).size,live.length);
    const args=live.filter(m=>work.material.get(m.key)!.mark.symbol==="x");
    if(t>.29||t<.2)assert.equal(args.length,t>.29?2:1);
    assert.ok(args.every(m=>m.sx===1&&m.sy===1));
    if(t>=.5){
      assert.equal(args.length,2);
      for(const m of live.filter(m=>m.part==="power"||m.part==="join")){
        const settled=work.states[2]!.marks.get(m.key)!.mark;
        assert.ok(Math.abs(m.x-settled.x)<1e-8);
        assert.equal(m.y,settled.y);
      }
    }
    const boxes=live.map(m=>({...m,b:ink({...work.material.get(m.key)!.mark,x:m.x,y:m.y,size:m.sy})}));
    for(const m of boxes)for(const n of boxes){
      if(m.key===n.key||m.part===n.part)continue;
      // The two calls briefly share their origin while separating.
      if(t<.31&&m.part.startsWith("call.")&&n.part.startsWith("call."))continue;
      const dx=Math.min(m.b.right,n.b.right)-Math.max(m.b.left,n.b.left);
      const dy=Math.min(m.b.bottom,n.b.bottom)-Math.max(m.b.top,n.b.top);
      assert.ok(dx<.001||dy<.001,`${t} ${m.key} vs ${n.key} ${dx} by ${dy}`);
    }
  }
});

test("reflow preserves both motion and the separate reading phases",()=>{
  const a=span(340,940,550,35,400,800,20,80),b=span(900,1700,1390,40,360,620,24,120);
  for(let i=0;i<=300;i++){
    const travel=i/300,t=onNewPaper(a,b,travel);
    const first=stageAt(a,travel),next=stageAt(b,t);
    assert.equal(first.phase,next.phase);
    assert.ok(Math.abs(next.progress-first.progress)<1e-10);
    assert.ok(Math.abs(onNewPaper(b,a,t)-travel)<1e-10);
  }
});
