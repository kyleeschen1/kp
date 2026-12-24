import { strict as assert } from "node:assert";
import test from "node:test";
import { layout, opticalLayout, type OpticalScale } from "../src/experiments/math-layout/layout.ts";
import { enclosureCases } from "../src/experiments/math-layout/enclosure-cases.ts";
import type { Notation } from "../src/experiments/math-layout/cases.ts";

test("enclosure reductions affect the interior only, preserving external identity and the bounded script floor",()=>{
  for (const {notation,id} of enclosureCases) for (const style of ["display","text"] as const) {
    for (const treatment of ["standard","nested","bounded"] as const) {
      const b = opticalLayout(notation,style,treatment);
      assert.equal(new Set(b.marks.map(m=>m.id)).size,b.marks.length);
      assert.ok(b.width>0 && b.marks.every(m=>isFinite(m.x+m.y+m.size) && m.x >= -1e-8 && m.x <= b.width));
      if (treatment !== "nested") assert.ok(b.marks.every(m=>m.size >= .5-1e-8));
      if (id === "baseline") assert.deepEqual(b, layout(notation,style));
    }
  }
  const inner = {occurrence:"inner",glyph:"i"};
  let n: Notation = {base:"x",sub:{base:"y",sub:inner}};
  for (let i=0;i<5;i++) n={parentheses:n};
  const value = (mode:OpticalScale) => opticalLayout(n,"display",mode).marks.find(m=>m.occurrence==="inner")!.size;
  assert.ok(Math.abs(value("bounded")-.5)<1e-12);
  assert.ok(value("nested")<.4);
  assert.equal(value("standard"),.5);
});

test("the extreme rows assemble whole caps and a variable number of stems without changing the original sheet",()=>{
  const parts = enclosureCases.filter(c=>c.id==="spread"||c.id==="deviations");
  for(const {notation} of parts){
    const box=opticalLayout(notation,"display","standard");
    assert.ok(box.marks.some(m=>m.id.endsWith(".cap")));
    assert.ok(box.marks.some(m=>m.id.endsWith(".foot")));
    assert.throws(()=>layout(notation), /assembled delimiter/);
  }
  const tall:Notation={matrix:Array.from({length:7},()=>["x","y"])};
  const signs=opticalLayout(tall,"display","standard").marks;
  const count=(side:string)=>signs.filter(m=>m.id.includes(side+".stem")).length;
  assert.ok(count("left")>0);
  assert.equal(count("left"),count("right"));
  assert.throws(()=>opticalLayout({matrix:Array.from({length:40},()=>["x"])},"display","standard"), /finite span/);
});
