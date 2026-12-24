import {strict as assert} from "node:assert";
import test from "node:test";
import {em,face,vertical} from "../src/experiments/math-layout/face/math-face.ts";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {stretch} from "../src/experiments/math-layout/face/stretch.ts";
import {prepareComparison} from "../src/experiments/math-layout/face/comparison.ts";
import {glyphPath} from "../src/experiments/math-layout/face/paint.ts";
import {reinforced} from "../src/experiments/math-layout/face/connector-edges.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";
import {pairMetrics} from "../scripts/kp-equation-pair-metrics.ts";
import wider from "../src/experiments/math-layout/face/open-pairs.generated.json" with {type:"json"};

test("attached limits distinguish sloping from centered operators without changing the sign",()=>{
  for(const operator of ["int","iint","iiint","oint"] as const)for(const display of [false,true]){
    const n={operator,upper:"n",lower:"D"};
    const current=typeset(n,{display}),old=typeset(n,{display,attached:false});
    assert.deepEqual(current.marks[0],old.marks[0]);
    const sign=current.marks[0]!;
    assert.equal(sign.kind,"glyph");
    const below=current.marks.find(m=>m.symbol==="D")!;
    assert.equal(below.y,sign.glyph.depth+em("FractionRuleThickness"));
    assert.equal(below.x,sign.glyph.width-sign.glyph.italic/2);
    const stack={...n,limits:"stack"} as const;
    assert.deepEqual(typeset(stack,{display}),typeset(stack,{display,attached:false}));
    assert.ok(Math.abs(old.depth-current.depth-.16)<1e-8);
  }
  for(const n of [{operator:"sum",limits:"side",lower:"i=0",upper:"n"},{base:"x",sub:"j"}] as const)
    assert.deepEqual(typeset(n),typeset(n,{attached:false}));
});
test("long angles preserve caps and slopes and refuse unsupported heights with a location",()=>{
  for(const char of ["⟨","⟩"]){
    const top=vertical(char,char).sizes.at(-1)!.glyph;
    const native=glyphPath(top,char);
    for(const h of [3.02,3.1,3.8,4.9,6]){
      const b=stretch("boundary",char,h,0,"long");
      const m=b.marks[0]!;
      assert.equal(m.kind,"glyph");
      assert.ok(Math.abs(b.depth+b.rise-h)<1e-8);
      assert.ok(Math.abs(b.rise-b.depth-2*em("AxisHeight"))<1e-8);
      const path=glyphPath(m.glyph,"boundary");
      assert.equal(path.replace(/[^A-Z]/g,""),native.replace(/[^A-Z]/g,""));
      assert.equal(path.includes("NaN"),false);
      assert.ok(Math.abs((m.glyph.width-top.width)*5+3-h)<1e-8);
    }
    const located=(e:unknown)=>e instanceof LayoutGap&&e.path==="boundary";
    assert.throws(()=>stretch("boundary",char,3.1,0),located);
    assert.throws(()=>stretch("boundary",char,6.001,0,"long"),located);
  }
  assert.throws(()=>prepareComparison("stress-columns",true,{angles:"font"}),/no extension/);
});
test("joined strokes have a single outer perimeter for each stem at every tested repeat count",()=>{
  for(const c of "√()[]{}⌊⌋⌈⌉|∥")for(const h of [3.12,4.77,8.3,29.5]){
    const pieces=stretch("bound",c,Math.max(h,vertical(c,c).sizes.at(-1)!.span+.05),0).marks;
    const d=reinforced(pieces);
    assert.equal(d.match(/M/g)?.length,c==="∥"?2:1);
    assert.doesNotMatch(d,/NaN|undefined/);
  }
  assert.throws(()=>reinforced(stretch("single","|",3.12,0).marks),/one assembled owner/);
  assert.throws(()=>reinforced([...stretch("a","[",4,0).marks,...stretch("b","]",4,0).marks]));
});
test("wider three-level spacing follows the contours of the selected forms",()=>{
  for(const level of [0,1,2] as const)
    assert.deepEqual(wider[level],pairMetrics(level,face.constants.FractionRuleThickness+16).changes);
  const before=typeset("PT+VV+Vb");
  const after=typeset("PT+VV+Vb",{openPairs:true});
  assert.ok(after.width>before.width+.1);
  assert.deepEqual(after.marks.map(m=>m.id),before.marks.map(m=>m.id));
});
