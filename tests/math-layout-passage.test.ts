import test from "node:test";
import assert from "node:assert/strict";
import { anchors,compositionPage } from "../src/experiments/math-layout/passage/page.ts";
import { orders } from "../src/experiments/math-layout/course/composition.ts";
import { mathML } from "../src/experiments/math-layout/face/reading.ts";
import {span,stageAt} from "../src/experiments/math-layout/passage/corridor.ts";
import {scopeReading} from "../src/experiments/math-layout/passage/scope.ts";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {projectKpTutorialMotionCorridor} from "../src/tutorial/kp-tutorial-motion.ts";

test("the permanent article follows the three checked states and both orders",()=>{
  const page=compositionPage();
  let prior=-1;
  for(const [i,step] of orders.fg.proof.steps.entries()){
    const start=page.indexOf(`id="${anchors[i]}"`),end=page.indexOf("</figure>",start);
    assert.ok(start>prior&&end>start);
    assert.ok(page.slice(start,end).includes(mathML(step.notation)));
    prior=end;
  }
  assert.equal(page.slice(0,page.indexOf('id="check"')).match(/<math /g)?.length,5);
  assert.equal(page.match(/<math /g)?.length,6);
  for(const c of Object.values(orders))assert.ok(page.includes("<strong>"+c.at(2).result+"</strong>"));
});

test("a longer instruction moves the opening but leaves the operation intact",()=>{
  for(const wrap of [80,150,330]){
    const s=span(325,325+wrap+370,325+wrap,36,430,800,20);
    let before=0;
    for(let i=0;i<=400;i++){
      const t=i/400,frame=stageAt(s,t);
      const owned=projectKpTutorialMotionCorridor({corridor:s.corridor,viewportHeight:800,anchorTop:430-36-t*s.length});
      assert.ok(Math.abs(frame.progress-owned.progress)<1e-10);
      if(frame.progress>0&&frame.progress<1)assert.equal(frame.visibility,1);
      if(frame.y<=325+wrap)assert.equal(frame.visibility,0);
      assert.ok(frame.progress>=before);
      before=frame.progress;
    }
    assert.equal(before,1);
    assert.equal(stageAt(s,1).visibility,0);
    assert.ok(Math.abs(stageAt(s,s.begin).y-325-wrap-50)<1e-9);
  }
  assert.throws(()=>span(0,10,11,2,30,700,15),/travel/);
});

test("the stage yields to the approaching prose before the next operation",()=>{
  const s=span(100,600,300,30,400,800,20,90);
  const samples=[.04,.13,.175,.2,.35,.44,.5].map(t=>stageAt(s,t));
  const [before,during,last,covered,still,reveal,ready]=samples.map(m=>m.visibility);
  assert.ok(before===1&&before>during!&&during!>last!&&last!>0);
  assert.ok(covered===0&&still===0&&reveal!>0&&ready===1);
  assert.ok(samples.every(m=>m.progress===0));
});

test("the two sides of the static square identity own separate occurrences",()=>{
  const s=scopeReading(),m=typeset(s.identity).marks;
  assert.equal(new Set(m.map(x=>x.occurrence)).size,m.length);
  assert.equal(m.map(x=>x.symbol).join(""),"32=3×3=9");
  assert.equal(s.square,s.v*s.v);
  assert.equal(s.square+s.v,s.result);
  assert.notEqual(s.square,s.other);
});
