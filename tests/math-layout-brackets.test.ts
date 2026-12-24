import {test} from "node:test";
import {strict as assert} from "node:assert";
import {enclosure,cap,joins,sides} from "../src/experiments/math-layout/night/bracket-model.ts";
import {layout,LayoutGap} from "../src/experiments/math-layout/layout.ts";

test("assembled ends preserve case twelve and its explicit fixed-height gap",()=>{
  const plan=enclosure();
  const small=layout(plan.source);
  assert.throws(()=>layout(plan.target),LayoutGap);
  assert.deepEqual(small.marks.filter(m=>m.id.startsWith("root.cell")).map(m=>m.id),
    plan.tracks.flatMap(t=>t.first?[t.first.id]:[]));
  assert.equal(plan.from,2.4);
  assert.ok(Math.abs(plan.to-3.6)<1e-8);
  const sized=sides[0][1];
  for(const side of sides)for(const part of side)assert.equal(part.width,sized.width);
  for(let i=0;i<=1000;i++){
    const {height,segments,marks}=plan.frame(i/1000);
    let covered=cap-height/2;
    for(const {top,bottom} of segments){
      assert.ok(top<covered-.07);
      assert.ok(Math.abs(bottom-top-sized.rise-sized.depth)<1e-9);
      covered=bottom;
    }
    assert.ok(covered-(height/2-cap)>.07);
    assert.ok(Math.abs(segments[0]!.top+segments.at(-1)!.bottom)<1e-10);
    if(i<=500)assert.equal(marks[4]!.scale,0);
    else assert.equal(height,plan.to);
    assert.equal(marks[0]!.scale,1);
  }
  for(const v of [0,NaN,4.9])assert.throws(()=>joins(v),LayoutGap);
});
