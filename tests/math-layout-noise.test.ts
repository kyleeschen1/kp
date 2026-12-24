import test from "node:test";
import {strict as assert} from "node:assert";
import {batch,count,counts,variance} from "../src/experiments/math-layout/night/averaging.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout.ts";

test("the common component survives the equal-weight covariance calculation",()=>{
  assert.deepEqual(counts.map((_,i)=>count(i/3)),counts);
  assert.deepEqual(counts.map(n=>variance(n).total),[10,1.9,1.09,1.0009]);
  for(let n=1;n<=10000;n++){
    const {total,shared,independent,fresh}=variance(n);
    const diagonal=n*10;
    const cross=n*(n-1);
    assert.ok(Math.abs(total-(diagonal+cross)/(n*n))<1e-12);
    assert.equal(fresh,diagonal/(n*n));
    assert.equal(shared,1);
    assert.ok(Math.abs(independent*n-9)<1e-12);
    assert.ok(total>shared&&fresh<=total);
  }
  for(let i=1;i<=3000;i++)assert.ok(count(i/3000)>=count((i-1)/3000));
  for(const n of [0,2.5,NaN,10001])assert.throws(()=>variance(n),LayoutGap);
  assert.throws(()=>count(-1),LayoutGap);
});
test("switching the illustrative offset retains the individual observations",()=>{
  for(const n of counts){
    const plus=batch(n,1),minus=batch(n,-1);
    assert.equal(plus.length,Math.min(10,n));
    assert.deepEqual(plus.map(p=>p.error),minus.map(p=>p.error));
    plus.forEach((p,i)=>{
      assert.equal(p.id,minus[i]!.id);
      assert.equal(p.error**2,9);
      assert.equal(p.reading-minus[i]!.reading,2);
    });
  }
});
