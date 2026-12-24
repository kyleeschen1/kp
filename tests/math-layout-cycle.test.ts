import {test} from "node:test";
import {strict as assert} from "node:assert";
import {compileExpression,differentiate} from "../src/math/expression.ts";
import {series,derivative,cyclePlan,checkOrder,questions} from "../src/experiments/math-layout/night/cycle-model.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("the existing differentiator closes the cycle and predicts held-out orders",()=>{
  assert.deepEqual(series.map(r=>r.label),["sin x","cos x","−sin x","−cos x"]);
  let f=series[0]!.expression;
  for(let n=0;n<=104;n++){
    assert.deepEqual(f,derivative(n).row.expression);
    for(const x of [-2.6,0,1.1])
      assert.ok(Math.abs(compileExpression(f)({x})-Math.sin(x+n*Math.PI/2))<1e-12);
    f=differentiate(f,"x");
  }
  for(const [i,n] of questions.entries()){
    const target=[1,2,3,0][i]!;
    assert.ok(checkOrder(n,target).match);
    assert.ok(!checkOrder(n,(target+1)%4).match);
  }
  for(const n of [1.5,-1,Infinity])assert.throws(()=>derivative(n),LayoutGap);
});

test("the fold preserves seats, direct seek and card separation on both boards",()=>{
  for(const narrow of [false,true]){
    const plan=cyclePlan(narrow);
    assert.deepEqual(plan.sample(0),plan.sample(1));
    for(let n=0;n<=500;n++){
      const poses=plan.sample(n/1000),back=plan.sample(1-n/1000);
      for(const [i,pos] of poses.entries()){
        assert.ok(Math.abs(pos.x-back[i]!.x)<1e-8&&Math.abs(pos.y-back[i]!.y)<1e-8);
        for(const [j,b] of poses.entries())if(j>i)
          assert.ok(Math.abs(pos.x-b.x)>=(narrow?101:123)||Math.abs(pos.y-b.y)>=(narrow?51:49),
            (narrow?"stacked":"wide")+" collision at "+n+" for "+i+", "+j);
      }
    }
  }
});
