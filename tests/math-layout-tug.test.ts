import {strict as assert} from "node:assert";
import test from "node:test";
import {indices,sum,tugPose} from "../src/experiments/math-layout/studies/tug-model.ts";
import {notation,fixedRow,uses} from "../src/experiments/math-layout/night/indexed-sum.ts";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {ink} from "../src/experiments/math-layout/face/box.ts";

test("row, column and reading links partition both subscripts of a_22 by binding",()=>{
  const marks=Object.values(notation(sum,false)).flatMap(n=>typeset(n).marks);
  for(const i of ["i","j"] as const){
    const include=indices[i].refs;
    const printed=marks.filter(m=>include.has(m.occurrence));
    assert.equal(printed.map(m=>m.symbol).join(""),i==="i"?"ii2222":"jjj112233");
    assert.equal(include.size,printed.length+1);
    assert(include.has(indices[i].prose));
  }
  assert(indices.i.refs.has(fixedRow.at(2)));
  assert(indices.j.refs.has(uses.column+".2"));
  assert(![...indices.i.refs].some(id=>indices.j.refs.has(id)));
  assert.deepEqual(indices.j.map.identities[0]!.memberIds,[uses.counter,uses.column,uses.component]);
});
test("a single lift returns exactly, with no residual pull or second wave",()=>{
  const sequence=Array.from({length:1001},(_,i)=>tugPose("j",i/1000,"nudge",0));
  const dy=sequence.map(s=>s.displacement);
  assert.equal(Math.min(...dy),-.085);
  assert.equal(dy.findIndex(v=>v<0),101);
  assert.equal(dy.filter((v,i)=>v<(dy[i-1]??v)&&v<(dy[i+1]??v)).length,1);
  for(let t=1000;t>=0;t--){
    const p=t/1000;
    assert.equal(tugPose("j",p,"pull",500).displacement,.12);
    assert.equal(tugPose("i",p,"nudge",1,true).displacement,0);
    assert.equal(tugPose("j",p,"still",1).displacement,0);
    assert.deepEqual(tugPose("j",p,"nudge",0),sequence[t]);
  }
  assert.throws(()=>tugPose("i",.5,"pull",NaN));
  const marks=typeset(notation(sum,false).sum).marks;
  const bottom=ink(marks.find(m=>m.symbol==="∑")!).bottom;
  const top=ink(marks.find(m=>m.occurrence===uses.counter)!).top;
  assert(top+tugPose("j",.45,"nudge",-10).displacement-bottom>.04);
});
