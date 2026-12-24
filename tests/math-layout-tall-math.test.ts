import { test } from "node:test";
import assert from "node:assert/strict";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";
import { tallCases } from "../src/experiments/math-layout/face/tall-cases.ts";
import { extent,ink } from "../src/experiments/math-layout/face/box.ts";
import { em,face,vertical } from "../src/experiments/math-layout/face/math-face.ts";
import { joins,stretch } from "../src/experiments/math-layout/face/stretch.ts";
import { cases,tex,type Notation } from "../src/experiments/math-layout/cases.ts";
import { layout,LayoutGap } from "../src/experiments/math-layout/layout.ts";

const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-7,a+" should match "+b);

test("the same notation preserves all measured ink under two script sizes and three enclosure policies",()=>{
  for(const {notation} of [...tallCases,...cases]){
    for(const display of [true,false])for(const optics of ["standard","bounded","nested"] as const){
      const b=typeset(notation,{display,optics});
      const a=extent(b.marks);
      assert.ok(b.width>0&&a.top>=-b.rise-1e-8&&a.bottom<=b.depth+1e-8);
      assert.equal(new Set(b.marks.map(m=>m.occurrence)).size,b.marks.length);
      if(optics!=="nested")assert.ok(b.marks.every(m=>m.size>=.5-1e-8));
    }
  }
  const b=typeset(tallCases[0]!.notation);
  const x=b.marks.find(m=>m.symbol==="x")!;
  assert.deepEqual(x.roles,["sample.x","coordinate","inner","distance"]);
  assert.equal(x.occurrence,"sample.x");
  for(const [c,d,s] of [["i",1,.7],["j",2,.5],["3",2,.5]] as const){
    const target=b.marks.find(m=>m.symbol===c)!;
    assert.equal(target.level,d);
    near(target.size,s);
  }
  const item={occurrence:"same",glyph:"x"};
  assert.throws(()=>typeset({row:[item,item]}),/distinct identity/);
  const twins=typeset(tallCases.find(c=>c.id==="columns")!.notation).marks.filter(m=>m.roles.includes("coordinate"));
  assert.deepEqual(twins.map(m=>m.occurrence),["first.x","sample.x"]);
});

test("stretch by the actual connector capacities and preserve both endpoints, symmetry and total span",()=>{
  for(const c of "√()[]{}⌊⌋⌈⌉|∥"){
    const last=vertical(c,c).sizes.at(-1)!;
    for(const span of [.8,1.55,2.85,3.25,3.7,4.812,8,13.829,47.99]){
      const b=stretch("bound",c,span,0),h=b.rise+b.depth;
      assert.ok(h>=span-1e-8,c);
      near((b.rise-b.depth)/2,em("AxisHeight"));
      if(span>last.span){
        near(h,span);
        for(let i=1;i<b.marks.length;i++){
          const previous=ink(b.marks[i-1]!),next=ink(b.marks[i]!);
          assert.ok(next.bottom-previous.top>=face.minOverlap-1e-8,c);
        }
        if(c==="{"){
          const center=ink(b.marks[(b.marks.length-1)/2]!);
          near((center.bottom+center.top)/2,-em("AxisHeight"));
        }
      }
    }
  }
  const equal=joins([.03,.5,.5,.03],.22);
  near(equal[0]!,.03);near(equal[1]!,.12);near(equal[2]!,.12);
  assert.throws(()=>stretch("left","⟨",4,0),/no extension/);
  assert.throws(()=>stretch("right","(",Infinity,0),LayoutGap);
});

test("roofs meet their own signs and clear the body even above the largest fixed radical",()=>{
  for(const body of ["x",{numerator:"a",denominator:"b"},{matrix:[["a"],["b"],["c"],["d"]]}] satisfies Notation[]){
    for(const display of [true,false]){
      const b=typeset({root:body,index:"3"},{display});
      const sign=extent(b.marks.filter(m=>m.id.startsWith("root.sign")));
      const roof=ink(b.marks.find(m=>m.id==="root.roof")!);
      const inside=extent(b.marks.filter(m=>m.id.startsWith("root.body")));
      near(roof.top,sign.top);
      assert.ok(sign.right>=roof.left);
      assert.ok(inside.top-roof.bottom>=em(display?"RadicalDisplayStyleVerticalGap":"RadicalVerticalGap")-1e-8);
      assert.ok(sign.bottom>=inside.bottom-1e-8);
    }
  }
  const half:Notation={left:"[",fenced:"0,1",right:")"};
  assert.equal(tex(half),"\\left[0,1\\right)");
  assert.throws(()=>layout(half),/explicit delimiter/);
});
