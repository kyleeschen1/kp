import test from "node:test";
import { strict as assert } from "node:assert";
import { address,prepareFree,release,traces } from "../src/experiments/math-layout/course/spring-run.ts";
import { standard } from "../src/experiments/math-layout/course/orbit.ts";
import { coil } from "../src/experiments/math-layout/course/spring-figure.ts";

test("charts and ruler use one sampling law with a fixed scale per replay",()=>{
  for(const s of [standard,{...standard,startM:0},{...standard,massKg:3,rateNPerM:2,startM:-.5,speedMPerS:.8}]){
    const run=prepareFree(s);
    assert.deepEqual(run.points[250],run.at(4));
    for(const f of run.points)for(const q of traces)assert.ok(Math.abs(f[q])<=run.scale[q]+1e-10);
    assert.equal(run.points[0]!.t,0);
    assert.equal(run.points.at(-1)!.t,8);
    for(const x of [83,209,335]){
      const wire=coil(22,x,98);
      assert.ok(wire.startsWith("M22 98"));
      assert.ok(wire.endsWith("H"+x));
      assert.equal(wire.split("C").length,14);
    }
  }
});
test("a selected instant preserves parameters, refuses duplicate or off-step settings and round trips",()=>{
  const s={...standard,speedMPerS:-.3};
  const params=new URLSearchParams(address(s,.693,new URLSearchParams("view=spring&at=7")));
  assert.equal(params.get("view"),"spring");
  assert.equal(params.get("at"),"693");
  assert.deepEqual(release(params),s);
  for(const bad of ["massKg=-1","speedMPerS=NaN","startM=.11","rateNPerM=3&rateNPerM=4","startM="])
    assert.throws(()=>release(new URLSearchParams(bad)));
});
