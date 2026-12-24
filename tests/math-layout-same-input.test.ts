import { test } from "node:test";
import assert from "node:assert/strict";
import { comparisons,distance,prepareComparison } from "../src/experiments/math-layout/face/comparison.ts";
import { mathML } from "../src/experiments/math-layout/face/reading.ts";
import { LayoutGap } from "../src/experiments/math-layout/layout-values.ts";
import { tex } from "../src/experiments/math-layout/cases.ts";

test("each of 80 comparisons supplies the same expression to both references and the independent reader",()=>{
  assert.equal(new Set(comparisons.map(c=>c.id)).size,80);
  assert.equal(comparisons.filter(c=>c.pack!=="stress").length,64);
  for(const {id} of comparisons)for(const display of [false,true]){
    const {source,math,box,sample}=prepareComparison(id,display);
    assert.ok(source.length&&box.marks.length);
    assert.match(math,/^<math .*<\/math>$/);
    assert.doesNotMatch(math,/undefined|NaN/);
    if(sample.kind==="formula"){
      assert.equal(source,tex(sample.input));
      assert.equal(math,mathML(sample.input,display));
    }else {
      assert.ok(source.includes("\\begin{aligned}"));
      assert.equal(math.match(/<mtr>/g)?.length,sample.input.length);
    }
  }
  assert.throws(()=>prepareComparison("missing",true),LayoutGap);
});
test("the accessible math tree preserves bounds, phantom, roots, scripts and grid cells without executing written content",()=>{
  const script=mathML({operator:"int",lower:"0",upper:"1"});
  assert.match(script,/<msubsup>/);
  assert.match(mathML({operator:"sum",lower:"0",upper:"1"}),/<munderover>/);
  assert.match(mathML({operator:"sum",lower:"0",upper:"1"},false),/<msubsup>/);
  assert.match(mathML({root:{base:"x",sub:"1",sup:"2"},index:"3"}),/<mroot><msubsup>/);
  assert.match(mathML({phantom:"1"}),/<mphantom>/);
  const table=mathML({matrix:[["xy",">"],["1","<"]]});
  assert.equal(table.match(/<mtd>/g)?.length,4);
  assert.match(table,/&gt;/);assert.match(table,/&lt;/);
  assert.doesNotMatch(mathML("<script>"),/<script>/);
  const a={width:1,rise:2,depth:3},b={width:1.1,rise:3,depth:3.2};
  assert.deepEqual(distance(a,b),{key:"rise",change:-1});
  assert.throws(()=>distance(a,{...b,width:NaN}),LayoutGap);
});
