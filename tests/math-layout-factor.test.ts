import test from "node:test";
import assert from "node:assert/strict";
import { factorStudy } from "../src/experiments/math-layout/course/factor-math.ts";
import { pieceTracks } from "../src/experiments/math-layout/course/piece-tracks.ts";
import { sourceText } from "../src/experiments/math-layout/latex/projection.ts";
import { sampleKpLessonCanonicalDistributionMotion } from "../src/animation/distribution-motion-profile.ts";
import { branch } from "../src/experiments/math-layout/slot-sample.ts";
import { distributionMs } from "../src/experiments/math-layout/lesson-time.ts";
import { part } from "../src/experiments/math-layout/course/proof-tracks.ts";

test("common factors have two exact sources and cancellation retains all three ancestors",()=>{
  for(let x=-5;x<=5;x++){
    const a=factorStudy("shared",x),b=factorStudy("missing",x);
    if(!x){
      for(const item of [a,b]){assert.equal(item.kind,"undefined");assert.ok(!("proof" in item));}
      continue;
    }
    assert.equal(a.kind,"play");
    assert.equal(a.actual,a.proposed);
    assert.deepEqual(a.history["factor.first"]!.map(o=>o.term),["xa","xb"]);
    assert.deepEqual(a.history.unit.map(o=>sourceText(a.input,o.span)),["x","x","x"]);
    assert.equal(new Set(a.history.unit.map(o=>o.span.start)).size,3);
    assert.equal(b.kind,"missing");
    assert.equal(b.actual===b.proposed,x===1);
    assert.equal(b.witness.actual,3.5);
    assert.ok(!("proof" in b));
  }
  assert.throws(()=>factorStudy("missing",NaN));
});
test("many-to-one follows the exact reverse of distribution and each settled mark agrees with the independent layout",()=>{
  const a=factorStudy("shared",2);assert.equal(a.kind,"play");
  const p=pieceTracks(a.proof);
  assert.equal(a.proof.moves[0]?.ms,distributionMs);
  for(let k=0;k<=1000;k++){
    const sample=p.sample(k/1000),visible=sample.filter(m=>m.opacity>0);
    assert.equal(new Set(sample.map(m=>m.key)).size,sample.length);
    assert.ok(visible.every(m=>Number.isFinite(m.x+m.y+m.sx+m.sy+m.opacity)&&m.sx>0&&m.sy>0));
    if(k<250){
      const frame=sampleKpLessonCanonicalDistributionMotion(1-k/250);
      const m=p.states[1]!.groups.get("factor.first")![0]!.mark;
      assert.equal(m.kind,"glyph");
      const path=branch({m,leader:p.states[0]!.groups.get("factor.first")![0]!.mark,
        end:p.states[0]!.groups.get("factor.second")![0]!.mark,
        clearance:p.states[1]!.box.rise+m.y+.25*m.size,height:m.size*(m.glyph.rise+m.glyph.depth)},frame);
      const copy=sample.find(m=>m.part==="factor.second")!;
      assert.deepEqual([copy.x,copy.y,copy.opacity],[path.x,path.y,path.opacity]);
      assert.equal(sample.find(t=>t.part==="open")?.opacity,1-path.opacity);
    }
    if(k%250===0){
      const state=p.states[k/250]!;
      assert.equal(visible.length,state.marks.size);
      for(const pose of visible){
        const {mark}=state.marks.get(pose.key)!;
        assert.ok(Math.abs(pose.x-mark.x)+Math.abs(pose.y-mark.y)<1e-9);
        assert.ok(Math.abs(pose.sx-mark.size*(mark.kind==="rule"?mark.width:1))<1e-9);
      }
    }
  }
  const midway=p.sample(.109);
  p.sample(1);p.sample(.72);p.sample(0);
  assert.deepEqual(p.sample(.109),midway);
  for(const source of ["x",part("factor.first","y")]){
    assert.throws(()=>pieceTracks({...a.proof,steps:[{...a.proof.steps[0]!,notation:source},...a.proof.steps.slice(1)]}));
  }
});
