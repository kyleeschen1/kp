import test from "node:test";
import assert from "node:assert/strict";
import {attention,basis,hinge,links,locate,pose,vector} from "../src/experiments/math-layout/basis/model.ts";
import {validateKpCrossViewCorrespondenceMap} from "../src/tutorial/cross-view-correspondence.ts";

test("the inverse coordinates reconstruct the fixed vector throughout the turn",()=>{
  for(let i=0;i<=360;i++){
    const {first,second,one,two}=basis(i/4);
    for(const axis of ["x","y"] as const){
      assert.ok(Math.abs(one[axis]*first+two[axis]*second-vector[axis])<1e-12);
    }
    assert.ok(Math.abs(first*first+second*second-5)<1e-12);
  }
  assert.equal(Math.round(basis(90).first),1);
  assert.equal(Math.round(basis(90).second),-2);
  assert.throws(()=>basis(91));
  assert.throws(()=>pose("rotate",NaN));
});
test("the projection fixes both anchors and changes only the normal",()=>{
  for(let i=0;i<=100;i++){
    const [a,b,c,d,tx,ty]=hinge(i/100);
    assert.deepEqual([tx,ty],[0,0]);
    assert.ok(Math.abs(a*2-c-2)<1e-12);
    assert.ok(Math.abs(b*2-d+1)<1e-12);
    assert.ok(Math.abs(a*d-b*c-Math.cos(i*Math.PI/400))<1e-12);
  }
});
test("direct entry, reversal and reduced motion have deterministic poses",()=>{
  const stops=[50,250,780,1550,1760];
  const sample=(y:number)=>{
    const {step,progress}=locate(y,stops,480);
    return pose(step,progress);
  };
  const poses=[0,250,380,780,1020,1260,1550,1760].map(sample);
  assert.equal(poses[4]!.frame.degrees,45);
  assert.equal(sample(1260).frame.degrees,90);
  assert.equal(sample(780).frame.degrees,0);
  assert.deepEqual(sample(1020),poses[4]);
  assert.deepEqual(locate(780,stops,0),{step:"rotate",progress:1});
  assert.deepEqual(validateKpCrossViewCorrespondenceMap(links),[]);
  assert.equal(attention.transmissions.length,4);
});
