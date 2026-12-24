import { strict as assert } from "node:assert";
import test from "node:test";
import { free,standard } from "../src/experiments/math-layout/course/orbit.ts";
import { damped,prepareDamped } from "../src/experiments/math-layout/course/damped.ts";

test("the double root, either adjacent limit and zero drag give the same initial value solution where they meet",()=>{
  const s={...standard,speedMPerS:-.27};
  const critical=damped(s,1),lo=damped(s,1-1e-11),hi=damped(s,1+1e-11);
  const plain=free(s),zero=damped(s,0);
  for(let i=0;i<=800;i++){
    const t=i/100,answer=(s.startM+(s.speedMPerS+2*s.startM)*t)*Math.exp(-2*t);
    assert.ok(Math.abs(critical.at(t).x-answer)<1e-12);
    for(const q of ["x","v","a","total"] as const){
      for(const candidate of [lo,hi])assert.ok(Math.abs(candidate.at(t)[q]-critical.at(t)[q])<1e-9);
      assert.ok(Math.abs(plain.at(t)[q]-zero.at(t)[q])<1e-10);
    }
  }
  assert.ok(damped(standard,.2).at(2).x<0);
  assert.ok(damped(standard,1.8).at(2).x>stdCriticalPosition());
  function stdCriticalPosition(){return damped(standard,1).at(2).x;}
  for(const z of [-1,Infinity,NaN,2.51])assert.throws(()=>damped(s,z));
});

test("every damping regime balances forces and accounts for mechanical losses including a pushed mass",()=>{
  for(const z of [0,.02,.25,.94,1,1.06,2.5])for(const s of [standard,
    {...standard,massKg:.5,rateNPerM:16,startM:-.5,speedMPerS:.8},
    {...standard,massKg:3,rateNPerM:2,startM:.5,speedMPerS:-.8}]){
    const law=prepareDamped(s,z);
    assert.ok(Math.abs(law.at(0).v-s.speedMPerS)<1e-12);
    let total=law.initial.total;
    const h=1e-6;
    for(let i=1;i<2000;i++){
      const t=i/250, f=law.at(t),a=law.at(t-h),b=law.at(t+h);
      assert.ok(f.total<=total+1e-11);total=f.total;
      assert.ok(Math.abs((b.v-a.v)/(2*h)-f.a)<1e-6);
      assert.ok(Math.abs((b.total-a.total)/(2*h)+law.damping*f.v*f.v)<1e-6);
      assert.ok(f.drag*f.v<=0 && Math.abs(f.force-(f.restoring+f.drag))<1e-10);
      for(const k of ["x","v","a"] as const)assert.ok(Math.abs(f[k])<=law.scale[k],k);
    }
  }
});
