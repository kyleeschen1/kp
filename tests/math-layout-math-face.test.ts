import {test} from "node:test";
import assert from "node:assert/strict";
import {registerHooks} from "node:module";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";
import {operators} from "../src/experiments/math-layout/operators.ts";

// Load into a fresh test process under an actual import guard. A successful
// metric lookup must not need another renderer or even the outline payload.
const seen:string[]=[];
const guard=registerHooks({
  resolve(specifier,context,next) {
    const result=next(specifier,context);
    if(/katex|mathjax|math-layout\/layout\.ts|references\.ts/i.test(result.url))
      throw Error("Reference dependency reached by independent geometry "+result.url);
    seen.push(result.url);
    return result;
  }
});
const geometry=await import("../src/experiments/math-layout/face/math-face.ts");
const measured=[...seen];
const {outline}=await import("../src/experiments/math-layout/face/outlines.ts");
guard.deregister();

test("load measured geometry without a TeX runtime or the outline payload",()=>{
  assert.ok(measured.some(p=>p.includes("kp-equation-metrics")));
  assert.ok(!measured.some(p=>p.includes("outlines")));
  assert.ok(seen.some(p=>p.includes("kp-equation-outlines")));
  const {face,em,lookup,scriptScale}=geometry;
  assert.equal(face.units,1000);
  assert.equal(Object.keys(face.constants).length,56);
  assert.equal(em("AxisHeight"),.25);
  assert.equal(em("RadicalDisplayStyleVerticalGap"),.148);
  assert.equal(em("FractionRuleThickness"),.04);
  assert.equal(face.minOverlap,.02);
  assert.equal(scriptScale(1),.7);assert.equal(scriptScale(2),.5);
  const x=lookup("x","root");
  assert.deepEqual(x,{id:"u1D465",width:.572,bearing:.029,left:.029,right:.527,rise:.442,depth:.011,italic:0});
  assert.equal(lookup("f","base").italic,.09);
  assert.equal(lookup("h","base").id,"uni210E");
  assert.equal(lookup("π","pi").id,"u1D70B");
  assert.equal(lookup("x","x",1).width,.648);
  assert.equal(lookup("x","x",2).width,.792);
  assert.notEqual(lookup("x","x",0,"upright").id,x.id);
  assert.ok(lookup("=","relation").depth<0);
});

test("every selected metric has genuine ink, including extensions and script alternates",async()=>{
  const {default:data}=await import("../src/assets/fonts/kp-equation/kp-equation-metrics.generated.json",{with:{type:"json"}});
  const {default:ink}=await import("../src/assets/fonts/kp-equation/kp-equation-outlines.generated.json",{with:{type:"json"}});
  assert.equal(geometry.face.glyphCount,761);
  assert.deepEqual(Object.keys(data.glyphs),Object.keys(ink));
  for(const id of Object.keys(data.glyphs)){
    const m=geometry.measure(id,id);
    assert.ok(m.width>0&&m.right>m.left&&m.rise+m.depth>0,id);
    assert.match(outline(id,id),/^M[-0-9.MmLlHhVvCcSsQqTtZz ]+$/);
  }
  for(const char of Object.keys(data.variants)){
    const {sizes,parts}=geometry.vertical(char,char);
    for(const [i,size] of sizes.entries()){
      assert.ok(size.span>(sizes[i-1]?.span??0));
      assert.ok(size.glyph.rise+size.glyph.depth>0);
    }
    if(parts){
      assert.ok(parts.some(p=>p.extend));
      // A floor or ceiling has a free end supplied by the extender.
      if(!parts[0]!.extend)assert.equal(parts[0]?.start,0);
      if(!parts.at(-1)!.extend)assert.equal(parts.at(-1)?.end,0);
      for(const p of parts){
        assert.ok(p.start<=p.span&&p.end<=p.span);
        if(p.extend)assert.ok(Math.min(p.start,p.end)>=geometry.face.minOverlap);
      }
      for(let i=1;i<parts.length;i++)
        assert.ok(Math.min(parts[i-1]!.end,parts[i]!.start)>=geometry.face.minOverlap);
    }
  }
});
test("each large operator meets the font threshold and multiple integral advances come from hmtx",()=>{
  const large=(c:string)=>geometry.operatorGlyph(c,"body",true);
  for(const c of Object.values(operators)){
    const display=large(c),text=geometry.operatorGlyph(c,"body",false);
    assert.ok(display.rise+display.depth>=geometry.em("DisplayOperatorMinHeight")-.002,c);
    assert.ok(display.rise+display.depth>text.rise+text.depth,c);
  }
  assert.deepEqual(["∫","∬","∭","∮"].map(c=>large(c).width),[.999,1.419,1.839,.999]);
  assert.equal(large("∫").italic,.591);
  assert.equal(large("∫").rise,1.361);
  assert.equal(large("∫").depth,.861);
});
test("missing shapes, sequence masquerading as glyph, and inherited names produce located gaps",()=>{
  const here=(e:unknown)=>e instanceof LayoutGap&&e.path==="denominator";
  for(const name of ["🚌","xy","toString","__proto__",""]){
    assert.throws(()=>geometry.lookup(name,"denominator"),here);
    assert.throws(()=>geometry.measure(name,"denominator"),here);
    assert.throws(()=>outline(name,"denominator"),here);
    assert.throws(()=>geometry.vertical(name,"denominator"),here);
  }
});
