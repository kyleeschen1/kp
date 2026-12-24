import { strict as assert } from "node:assert";
import test from "node:test";
import { forced,prepareDriven } from "../src/experiments/math-layout/course/forced.ts";
import { damped } from "../src/experiments/math-layout/course/damped.ts";
import { standard } from "../src/experiments/math-layout/course/orbit.ts";

test("exact resonance, near resonance and detuning have a continuous finite-time limit",()=>{
  const s={...standard,startM:0};
  const resonant=forced(s,0,1,1);
  assert.equal(resonant.periodicAmplitude,null);
  for(const [z,r] of [[0,1],[0,1+1e-10],[0,1-1e-10],[1e-10,1],[1e-10,1+1e-10]] as const){
    const law=forced(s,z,r,1);
    for(let i=0;i<=200;i++){
      const t=i/25, e=law.at(t);
      assert.ok(Math.abs(e.x-t*Math.sin(2*t)/4)<1e-7);
      assert.ok(Math.abs(e.v-(Math.sin(2*t)+2*t*Math.cos(2*t))/4)<1e-7);
    }
  }
  const matched=forced(standard,.2,1,1);
  assert.ok(Math.abs(matched.periodicAmplitude!-.625)<1e-12);
  assert.equal(forced(standard,0,1,0).periodicAmplitude,0);
  for(const r of [0,NaN,3])assert.throws(()=>forced(standard,0,r,1));
  for(const f of [-1,Infinity,NaN])assert.throws(()=>forced(standard,.5,1,f));
});

test("input minus dissipation equals mechanical power across all three regimes, either side of the stable solver switch",()=>{
  for(const s of [standard,{...standard,massKg:.5,rateNPerM:16,startM:-.5,speedMPerS:.8}]){
    for(const z of [0,.2,.49999999,.5,1,2.5])for(const ratio of [.25,.9,1,1.15,2]){
      const run=prepareDriven(s,z,ratio,2);
      assert.equal(run.at(0).x,s.startM);
      assert.equal(run.at(0).v,s.speedMPerS);
      const unforced=damped(s,z);
      const off=forced(s,z,ratio,0);
      const h=1e-5;
      for(let i=1;i<400;i++){
        const t=i/50,f=run.at(t),lo=run.at(t-h),hi=run.at(t+h);
        assert.ok(Math.abs((hi.x-lo.x)/(2*h)-f.v)<1e-6);
        assert.ok(Math.abs((hi.v-lo.v)/(2*h)-f.a)<1e-6);
        assert.ok(Math.abs((hi.total-lo.total)/(2*h)-(f.drive+f.drag)*f.v)<1e-5);
        assert.ok(Math.abs(f.restoring+f.drag+f.drive-s.massKg*f.a)<1e-10);
        assert.equal(off.at(t).x,unforced.at(t).x);
        for(const k of ["x","v","a"] as const)assert.ok(Math.abs(f[k])<=run.scale[k],k);
      }
    }
  }
});
