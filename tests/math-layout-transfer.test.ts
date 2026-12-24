import test from "node:test";
import assert from "node:assert/strict";
import {transfer,transferPhase} from "../src/experiments/math-layout/studies/transfer-model.ts";

test("origin, direction and validity survive a change of parent",()=>{
  for(const flip of [false,true])for(const kind of ["triangle","vertical","same"] as const){
    const slope=transfer("slope",kind,flip),distance=transfer("distance",kind,flip);
    assert.equal(distance.kind,"ready");
    assert.equal(distance.origin,"change.y");
    assert.equal(distance.segment.distance,Math.hypot(distance.segment.dx,distance.segment.dy));
    if(!distance.segment.dx){assert.equal(slope.kind,"undefined");continue;}
    assert.equal(slope.kind,"ready");
    assert.equal(slope.origin,distance.origin);
    assert.equal(slope.segment.slope.kind,"ratio");
    assert.equal(slope.segment.slope.value,4/3);
    assert.equal(slope.segment.dy,flip?-4:4);
  }
  const table=transfer("table","triangle",false);
  assert.equal(table.kind,"ready");
  const roof=table.rest.find(({end})=>end.symbol==="radical roof")!;
  const eq=table.rest.find(({end})=>end.symbol==="=")!;
  assert.equal(roof.begin.kind,"rule");assert.equal(roof.end.kind,"rule");
  assert.ok(roof.begin.width<roof.end.width);
  assert.equal(eq.begin.x,eq.end.x);
});
test("the two slots cannot be released or occupied in the wrong order",()=>{
  for(let i=0;i<=500;i++){
    const p=i/500,a=transferPhase(p,false),b=transferPhase(p,true);
    assert.ok(a.carrier&&!a.keep&&b.keep);
    assert.equal(b.carrier,b.owner!=="source");
    assert.ok(!a.release||a.t===1);
    assert.ok(!a.t||a.reserve===1);
    assert.equal(b.release,0);
    assert.equal(a.t,b.t);
  }
  assert.throws(()=>transferPhase(NaN,true));
});
