import {strict as assert} from "node:assert";
import test from "node:test";
import {compose,routes,solution} from "../src/experiments/math-layout/night/mechanics-routes.ts";
import {accumulate} from "../src/experiments/math-layout/night/net-force.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("two teaching routes preserve the event and change what is independently assessed",()=>{
  const a=compose("areas"),b=compose("integrate");
  assert.deepEqual(a.readings.slice(0,2),b.readings.slice(0,2));
  assert.deepEqual(a.readings.map(r=>r.provenance),["New","Reuse","Adapt","New"]);
  assert.doesNotMatch(JSON.stringify([a.assumed,a.permitted,a.readings,a.check]),/integr|calculus|∫|derivative|dp\/dt/i);
  assert.match(b.readings[2]!.text,/dp\/dt/);
  assert.equal(a.check.text.split("seconds.")[0],b.check.text.split("seconds.")[0]);
  assert.notDeepEqual(a.check.assesses,b.check.assesses);
  for(const p of [a,b]){
    const params=new URLSearchParams(p.demo);
    assert.equal(params.get("view"),"impulse");
    assert.equal(params.get("calculus"),p===a?"0":"1");
    const end=accumulate(Number(params.get("at"))*.003,{
      calculus:params.get("calculus")==="1",vectors:params.get("vectors")==="1"
    },true);
    assert.ok(end.kind==="vector");
    assert.equal(end.x,2);assert.equal(end.y,6);
    assert.match(p.readings[2]!.text,/\(2, 6\) N·s/);
    assert.doesNotMatch(JSON.stringify(p),/15 N|24 N/);
  }
  const lower=solution(a.check.id),upper=solution(b.check.id);
  assert.equal(lower.low,3);assert.equal(lower.high,15);
  assert.equal(upper.exact,8);assert.equal(upper.over,16);
  assert.match(lower.text,/5 and 17/);assert.match(upper.text,/\(−1, 10\)/);
  assert.ok(lower.low!<upper.exact!&&upper.exact!<lower.high!);
});
test("the local inventory refuses missing introductions, method changes and deferred tests",()=>{
  assert.throws(()=>compose("areas",["components","rectangles","sample"]),/arrows/);
  assert.throws(()=>compose("integrate",["direction","components"]),/signed area/);
  assert.throws(()=>compose("areas",routes.integrate.sequence),LayoutGap);
  assert.throws(()=>compose("areas",undefined,"exact"),LayoutGap);
  assert.throws(()=>compose("integrate",undefined,"bounds"),LayoutGap);
});
