import test from "node:test";
import assert from "node:assert/strict";
import {comparison,buildSteps,definition,inputs,isInput} from "../src/experiments/math-layout/passage/definition.ts";

test("composition keeps its real domain when a different rule rejects the intermediate value",()=>{
  for(const x of inputs){
    const rows=comparison(x);
    assert.equal(rows[0].x,x);
    assert.deepEqual(new Set(rows.map(r=>r.restricted.kind)),new Set(["outside","value"]));
    for(const row of rows){
      assert.equal(row.inner,row.x+1);
      assert.equal(row.result,row.x**2+3*row.x+2);
      assert.equal(row.restricted.kind,row.x>=-1?"value":"outside");
      if(row.restricted.kind==="outside"){
        assert.equal("value" in row.restricted,false);
        assert.equal(row.restricted.received,row.inner);
        assert.match(buildSteps(row)[3]!,/Stop/);
      }else assert.equal(row.result,row.restricted.value);
    }
    assert.equal(definition(x).match(/Undefined/g)?.length,1);
  }
  assert.deepEqual(comparison(2).map(r=>[r.x,r.inner,r.result]),[[2,3,12],[-2,-1,0]]);
  assert.equal(comparison(-1)[0].restricted.kind,"value");
  for(const bad of [Infinity,NaN,6,.01,-4.1])assert.equal(isInput(bad),false);
});
