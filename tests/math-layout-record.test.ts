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

test("continuous rail separates corresponding ink and makes room before admitting both additions",()=>{
  for(const t of [0,.5,1])assert.deepEqual(work.sample(t,true),work.sample(t));
  for(let i=0;i<=600;i++){
    const t=i/600;
    const marks=work.sample(t,true).filter(m=>m.opacity>0).map(m=>{
      const mark=work.material.get(m.key)!.mark;
      return {...m,symbol:mark.symbol,b:ink({...mark,x:m.x,y:m.y,size:m.sy})};
    });
    const inputs=marks.filter(m=>m.symbol==="x");
    assert.ok(inputs.every(m=>m.sx===1&&m.sy===1));
    if(t>=.5){
      assert.equal(inputs.length,2);
      const additions=marks.filter(m=>m.symbol==="1");
      assert.ok(!additions.length||additions.length===2&&additions[0]!.opacity===additions[1]!.opacity);
      const close=marks.find(m=>m.symbol===")"&&m.part.endsWith(".0"))!;
      const exponent=marks.find(m=>m.part==="power")!;
      const original=(k:string)=>work.states[1]!.marks.get(k)!.mark.x;
      const right=work.sample(.5).find(m=>m.part==="call.0"&&work.material.get(m.key)!.mark.symbol===")")!;
      assert.ok(Math.abs((exponent.x-close.x)-(original(exponent.key)-original(right.key)))<1e-9);
    }
    for(const [j,a] of marks.entries())for(const b of marks.slice(j+1)){
      if(t<.28&&a.symbol===b.symbol&&a.part==="call.0"&&b.part==="call.1")continue;
      const dx=Math.min(a.b.right,b.b.right)-Math.max(a.b.left,b.b.left);
      const dy=Math.min(a.b.bottom,b.b.bottom)-Math.max(a.b.top,b.b.top);
      assert.ok(dx<.001||dy<.001,`${t} ${a.key} meets ${b.key}`);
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
