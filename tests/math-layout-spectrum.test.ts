import {test} from "node:test";
import {strict as assert} from "node:assert";
import {bins,signals,coefficient,sampleBin} from "../src/experiments/math-layout/night/four-sample.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("four-point negative-exponent transform has exact quarter turns, signed contributions and phase at nonzero bins",()=>{
  const spectra=signals.map(signal=>bins.map(k=>coefficient(signal,k)));
  assert.deepEqual(spectra.map(row=>row.map(b=>b.magnitude)),[[0,2,0,2],[0,2,0,2],[4,0,0,0]]);
  assert.deepEqual(spectra.map(row=>row.map(b=>b.phase)),[[null,0,null,0],[null,-Math.PI/2,null,Math.PI/2],[0,null,null,null]]);
  for(const row of spectra)for(const bin of row){
    assert.equal(new Set(bin.steps.map(s=>s.id)).size,4);
    for(const [n,step] of bin.steps.entries()){
      const a=-2*Math.PI*bin.k*n/4;
      assert.ok(Math.abs(step.term.re-step.value*Math.cos(a))<1e-12);
      assert.ok(Math.abs(step.term.im-step.value*Math.sin(a))<1e-12);
      const sample=sampleBin(bin,(n+1)/4);
      assert.deepEqual(sample.unit,step.unit);
      assert.deepEqual(sample.weighted,step.term);
      assert.deepEqual(sample.sum,step.after);
      if(n<3){
        const onward=sampleBin(bin,(n+1)/4+1e-9);
        for(const key of ["unit","weighted","sum"] as const)
          assert.ok(Math.hypot(onward[key].re-sample[key].re,onward[key].im-sample[key].im)<1e-7);
      }
    }
    assert.deepEqual(sampleBin(bin,1).sum,bin.sum);
    assert.deepEqual(sampleBin(bin,0).sum,{re:0,im:0});
  }
  assert.throws(()=>coefficient(signals[0],4),LayoutGap);
  assert.throws(()=>sampleBin(spectra[0]![1]!,NaN),LayoutGap);
});
