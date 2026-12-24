import test from "node:test";
import assert from "node:assert/strict";
import {context,enclosure,receive} from "../src/experiments/math-layout/studies/enclosures.ts";

test("both sides bound the input and nested reduction stops at the shared floor",()=>{
  for(const input of ["x","fraction","nested"] as const)for(const kind of ["print","close","bounded"] as const){
    let call=enclosure(input,kind);
    let reduction=1;
    while(true){
      reduction*=call.scale;
      assert.ok(reduction>=.9-1e-9);
      const [l,r]=call.sides;
      assert.equal(l.height,r.height);
      assert.ok(l.y<call.body.bounds.top*call.scale);
      assert.ok(l.y+l.height>call.body.bounds.bottom*call.scale);
      assert.ok(l.x<call.offset+call.body.bounds.left*call.scale);
      assert.ok(r.x+r.width>call.offset+call.body.bounds.right*call.scale);
      if(call.body.kind==="leaf")break;
      call=call.body;
    }
  }
  assert.ok(enclosure("x","close").sides[0].height<enclosure("x","print").sides[0].height);
});
test("receive material before syntax and preserve independent meanings",()=>{
  assert.deepEqual((["group","application","product"] as const).map(kind=>context(kind).value),[2,6,8]);
  for(let i=0;i<=100;i++){
    const m=receive(i/100);
    assert.ok(!m.sides||m.material===1);
    assert.ok(!m.syntax||m.sides>0);
    assert.ok(m.scale>=1&&m.offset>=0);
  }
  assert.deepEqual(receive(1),{material:1,sides:1,syntax:1,scale:1,offset:0});
});
