import {test} from "node:test";
import {strict as assert} from "node:assert";
import {diagram,radius,routes} from "../src/experiments/math-layout/night/square-model.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout.ts";

test("compare affine compositions independently of a single coincidence",()=>{
  for(const t of [-10,-1,0,2,100]){
    const good=routes(2,t),bad=routes(3,t);
    assert.ok(good.equal&&good.coincide);
    assert.deepEqual(good.upper.rule,{m:2,b:2});
    assert.deepEqual(good.lower.rule,good.upper.rule);
    assert.equal(good.upper.end,t*2+2);
    assert.equal(bad.equal,false);
    assert.equal(bad.coincide,t===-1);
    assert.equal(bad.lower.end,3*t+3);
  }
  assert.throws(()=>routes(2,Infinity),LayoutGap);
});

test("each arrow remains on both current boundaries through the turn and definition",()=>{
  for(let i=0;i<=1000;i++){
    const {at,edges,open}=diagram(i/1000);
    assert.ok(open>=0&&open<=1);
    for(const {source,target,from,to} of edges){
      const a=at(from),b=at(to);
      assert.ok(Math.abs(Math.hypot(source.x-a.x,source.y-a.y)-radius)<1e-8);
      assert.ok(Math.abs(Math.hypot(target.x-b.x,target.y-b.y)-radius)<1e-8);
      assert.ok(Math.abs(Math.hypot(b.x-a.x,b.y-a.y)-Math.hypot(target.x-source.x,target.y-source.y)-2*radius)<1e-8);
    }
  }
  assert.throws(()=>diagram(NaN),LayoutGap);
});
