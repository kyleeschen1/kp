import assert from "node:assert/strict";
import test from "node:test";
import {directed, formula, linksForTriangle, trianglePlan} from "../src/experiments/math-layout/night/triangle-reading.ts";

test("signed legs, slope, and distance are independent of screen coordinates",()=>{
  for(const reversed of [true,false]){
    const segment=directed("triangle",reversed);
    assert.deepEqual([segment.dx,segment.dy],reversed?[-3,-4]:[3,4]);
    assert.equal(segment.distance,5);
    assert.deepEqual(segment.slope,{kind:"ratio",rise:4,run:3,value:4/3});
    assert.equal(segment.end.x-segment.start.x,38*segment.dx);
    assert.equal(segment.end.y-segment.start.y,-38*segment.dy);
    for(const [kind,d] of [["vertical",4],["same",0]] as const){
      const degenerate=directed(kind,reversed);
      assert.equal(degenerate.dx,0);
      assert.equal(degenerate.distance,d);
      assert.equal(degenerate.slope.kind,"undefined");
      assert.equal(formula("slope",degenerate),undefined);
      assert.ok(formula("distance",degenerate));
    }
  }
});

test("a handoff claims the original label or introduces a distinct reading, always at its own anchor",()=>{
  const links=linksForTriangle();
  assert.equal(links.identities.length,1);
  assert.equal(links.members.length,3);
  for(const stacked of [true,false]) for(const reversed of [false,true])
    for(const kind of ["triangle","vertical","same"] as const) for(const route of ["slope","distance"] as const){
      const segment=directed(kind,reversed);
      const plan=trianglePlan(segment,route,stacked);
      const first=plan.frame(0), last=plan.frame(1);
      assert.deepEqual(first.point,plan.from);
      assert.equal(+first.parked + +first.traveling,1);
      assert.deepEqual(last.point,plan.to??plan.from);
      assert.equal(last.parked,route==="distance");
      assert.equal(last.owner,plan.to?route:"triangle");
      const target=formula(route,segment);
      if (target) assert.equal(target.vacancy.marks.length,target.box.marks.length-2);
      for(let i=0;i<=100;i++){
        const {point}=plan.frame(i/100);
        assert.ok(point.x>=0&&point.y>=0&&point.x<plan.width&&point.y<plan.height);
      }
    }
});
