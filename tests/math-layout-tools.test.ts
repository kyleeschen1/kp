import {strict as assert} from "node:assert";
import test from "node:test";
import {records,rightRows,means,pairs,flow,snapshots,original,change} from "../src/experiments/math-layout/night/tool-examples.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("grouping compresses by key while the transform restores source order and identities",()=>{
  const result=means(records);
  assert.deepEqual(result.summary,[{key:"A",mean:3,origins:["L1","L3"]},{key:"B",mean:9,origins:["L2"]}]);
  assert.deepEqual(result.aligned.map(r=>r.mean),[3,9,3]);
  const reordered=means([records[1],records[2],records[0]]);
  assert.deepEqual(reordered.aligned.map(r=>[r.id,r.mean]),[["L2",9],["L3",3],["L1",3]]);
  const equal=means(records.map(r=>({...r,value:2})));
  assert.deepEqual(equal.aligned.map(r=>r.id),["L1","L2","L3"]);
  assert.deepEqual(means(records.map(r=>r.id==="L3"?{...r,value:6}:r)).aligned.map(r=>r.mean),[4,9,4]);
  assert.throws(()=>means([records[0],records[0]]),LayoutGap);
  assert.throws(()=>means([{...records[0],value:NaN}]),LayoutGap);
});
test("a repeated-key join keeps all compatible pairs exactly once",()=>{
  const join=pairs(records,rightRows);
  assert.equal(join.length,6);
  assert.deepEqual(join.map(p=>p.left+p.right),["L1R1","L1R2","L1R3","L3R1","L3R2","L3R3"]);
  assert.equal(pairs(records.filter(r=>r.key==="A"),rightRows.map(r=>r.id==="R3"?{...r,key:"B"}:r)).length,4);
  assert.throws(()=>pairs(records,[rightRows[2],rightRows[2]]),LayoutGap);
});
test("a simulated commit snapshots the staged version even after another edit",()=>{
  assert.deepEqual(snapshots.map(({head,index,working})=>[head,index,working]),[
    ["v1","v1","v1"],["v1","v1","v2"],["v1","v2","v2"],["v1","v2","v3"],["v2","v2","v3"]
  ]);
  const before=snapshots[3]!;
  assert.deepEqual(before.history,["v1"]);
  assert.deepEqual(snapshots[4]!.history,["v1","v2"]);
  assert.deepEqual(change(change(before,{kind:"stage"}),{kind:"commit"}).history,["v1","v3"]);
  assert.throws(()=>change(original,{kind:"commit"}),LayoutGap);
});
test("filtering a file and a stream preserve line identity while errors stay with their producer",()=>{
  const direct=flow("file"),pipe=flow("pipe");
  assert.deepEqual(direct.args,["grep","^A ","readings.txt"]);
  assert.deepEqual(pipe.args,["grep","^A "]);
  assert.deepEqual(pipe.producer,["cat","readings.txt"]);
  assert.deepEqual(direct.stdin,[]);
  assert.deepEqual(pipe.stdin,direct.read);
  assert.deepEqual(pipe.stdout,[{id:"L1",text:"A 2"},{id:"L3",text:"A 4"}]);
  assert.deepEqual(direct.stdout,pipe.stdout);
  for(const route of ["file","pipe"] as const){
    const missing=flow(route,true);
    assert.deepEqual([missing.stdin,missing.stdout],[[],[]]);
    assert.equal(missing.stderr[0]!.process,route==="file"?"grep":"cat");
  }
});
