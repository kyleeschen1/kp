import test from "node:test";
import {strict as assert} from "node:assert";
import {coefficients,contours,quartic,sample} from "../src/experiments/math-layout/night/fourth-order.ts";
import {evaluateKpTypedMatrix} from "../src/math/typed-semantic-math.ts";

test("the same semidefinite Hessian leaves three different fourth-order behaviors",()=>{
  const cases=coefficients.map(quartic);
  assert.deepEqual(cases.map(q=>q.verdict),["Strict minimum","Non-strict minimum","Saddle"]);
  for(const q of cases){
    assert.deepEqual(q.gradient,[0,0]);
    assert.deepEqual(q.matrix,[[2,0],[0,0]]);
    for(const t of [-1,-.5,-1e-5,0,1e-5,.5,1]){
      const dx=q.section("x",t),dy=q.section("y",t);
      assert.equal(dx.z,t*t);
      assert.equal(dy.z,q.a*t**4||0);
      const values=evaluateKpTypedMatrix(q.hessian.matrix,{x:0,y:t});
      assert.ok(Math.abs(values[1]![1]!-12*q.a*t*t)<1e-12);
    }
    for(const x of sample(v=>v))for(const y of [-.125,0,.125]){
      const z=q.evaluate({x,y});
      if(q.a>=0)assert.equal(z===0,q.a===0?x===0:x===0&&y===0);
    }
  }
});
test("every plotted contour samples the declared level on the typed function",()=>{
  for(const a of coefficients){
    const q=quartic(a),levels=contours(a);
    assert.equal(levels.some(p=>p.height<0),a<0);
    assert.equal(levels.some(p=>p.points.length===1),a>0);
    assert.ok(levels.some(p=>p.height===0&&p.points.some(({x,y})=>x===0&&y===0)));
    for(const {height,points} of levels)for(const point of points){
      assert.ok(Math.abs(q.evaluate(point)-height)<1e-12);
    }
  }
});
