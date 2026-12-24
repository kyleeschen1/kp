import {test} from "node:test";
import {strict as assert} from "node:assert";
import {compileExpression} from "../src/math/expression.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";
import {expansion,sampleGraphs,stationary,trace} from "../src/experiments/math-layout/night/parabolas.ts";

test("expansion leaves all coefficients and marked points fixed while the translated values change",()=>{
  assert.deepEqual([stationary.linear,stationary.intercept],[2,1]);
  for(const step of expansion)for(let x=-5;x<=6;x+=.25)
    assert.equal(step.read({x}),stationary.expand(x));
  for(const kind of ["trace","table"] as const)for(let i=0;i<=1000;i++){
    const {shifted,points,source}=sampleGraphs(kind,i/1000);
    assert.equal(source===trace.id,kind==="trace");
    for (const {x,y,offset} of points){
      assert.ok(Math.abs(shifted.at(x)-y)<1e-10);
      assert.ok(Math.abs(shifted.expand(x)-y)<1e-10);
      assert.ok(Math.abs(x-offset-shifted.h)<1e-10);
    }
    if(kind==="trace"||i<=500)assert.equal(shifted.k,0);
  }
  for(const [p,stage] of [[0,trace.source],[1,trace.target]] as const){
    const {points,shifted}=sampleGraphs("trace",p);
    assert.deepEqual(points,stage.points.map(({id,parameter,x,y})=>({id,offset:parameter,x,y})));
    for(const x of [-2,0,2])assert.equal(shifted.at(x),compileExpression(stage.expression)({x}));
  }
  const {shifted}=sampleGraphs("table",1);
  assert.deepEqual([shifted.h,shifted.k,shifted.linear,shifted.intercept],[3,2,-6,11]);
  assert.throws(()=>sampleGraphs("table",NaN),LayoutGap);
});
