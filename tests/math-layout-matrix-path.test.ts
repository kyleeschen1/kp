import test from "node:test";
import assert from "node:assert/strict";
import { action,inputs,selections } from "../src/experiments/math-layout/course/matrix-action.ts";
import { A,B,apply,singular } from "../src/experiments/math-layout/night/inverse-example.ts";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";
const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-10);
test("the moving grid, row products and columns agree at every stop, across singular and inverse cases",()=>{
  for(const map of ["shear","collapse"])for(const [key,,v] of inputs){
    const scene=action(map,key);
    assert.deepEqual(scene.sample(0,"auto").vector,v);
    const a=scene.sample(.75,"auto"),last=scene.sample(1,"auto");
    assert.deepEqual(a.vector,apply(map==="shear"?A:singular,v));
    assert.deepEqual(a.vector,scene.forward.output);
    assert.deepEqual(a.e1,[1,map==="shear"?0:2]);
    for(const choice of selections){
      const {focus,giving}=scene.sample(.25,choice);
      const ink=typeset(giving.expression);
      assert.ok(ink.marks.filter(m=>m.roles.includes(focus)).length>=2);
      assert.ok(typeset(giving.describe(focus).math).marks.length>2);
    }
    for(let tick=0;tick<=1000;tick++){
      const r=scene.sample(tick/1000,"auto");
      for(const j of [0,1] as const)close(r.vector[j],v[0]*r.e1[j]+v[1]*r.e2[j]);
      if(map==="shear")close(r.area,1);
      else {
        close(r.area,(1-r.move)*(1+2*r.move));
        const target=apply(singular,r.other!);
        close(target[0],a.vector[0]);close(target[1],a.vector[1]);
      }
    }
    if(map==="shear"){
      assert.equal(scene.inverse!.product.right,scene.forward.product.result);
      assert.deepEqual(last.vector,v);
      assert.deepEqual(last.vector,apply(B,a.vector));
      assert.equal(last.returning,true);
      for(const f of ["column0","column1"]){
        const undo=scene.sample(1,f);
        assert.deepEqual(undo.selectedBasis,undo.destination);
        assert.deepEqual(undo.selectedBasis,apply(B,f==="column0"?[1,0]:[0,1]));
      }
    }else{
      assert.equal(scene.inverse,undefined);
      assert.equal(last.area,0);
      assert.deepEqual(last.e1,last.e2);
      assert.notDeepEqual(scene.input,scene.alternate);
      assert.deepEqual(apply(singular,scene.alternate),a.vector);
    }
  }
});
test("row and column selections follow entries and refuse unrelated ids",()=>{
  const {forward,sample}=action("shear","example");
  assert.equal(forward.inspect(forward.product.left.rows[1]![1]!.id),"row1");
  assert.equal(forward.inspect(forward.product.right.rows[0]![0]!.id),"column0");
  assert.deepEqual(forward.output,[5,3]);
  assert.throws(()=>forward.inspect("no.such.entry"));
  assert.throws(()=>sample(.5,"row2"));assert.throws(()=>sample(NaN,"auto"));
  assert.throws(()=>action("unavailable","example"));
});
