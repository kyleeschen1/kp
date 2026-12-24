import {test} from "node:test";
import assert from "node:assert/strict";
import {layout} from "../src/experiments/math-layout/layout.ts";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {part,row} from "../src/experiments/math-layout/course/proof-tracks.ts";
import {pairMetrics} from "../scripts/kp-equation-pair-metrics.ts";
import corrections from "../src/experiments/math-layout/face/variable-pairs.generated.json" with {type:"json"};
import {reservation} from "../src/experiments/math-layout/studies/reservation.ts";

test("each measured spacing table matches its own optical forms",()=>{
  for(const level of [0,1,2] as const){
    const {changes,contacts}=pairMetrics(level);
    assert.equal(contacts,[62,33,14][level]);
    assert.deepEqual(changes,corrections[level]);
  }
  assert.equal(typeset("VV").width,typeset("V").width*2+.15);
  assert.equal(typeset("Vx").width,typeset("V").width+typeset("x").width);
  assert.ok(typeset(row("V",{base:"V",sup:"2"})).marks[1]!.x>typeset("V").width);
});
test("roles, nested rows and explicit occurrences cannot turn an infix sign into a prefix",()=>{
  for(const build of [typeset,layout])for(const text of ["a+b","a-b","a+-b","-a+b","a=b+c","Vb+VV","a+(b+c)"]){
    const plain=build(text);
    for(let i=0;i<text.length;i++)for(let j=i+1;j<=text.length;j++){
      const labeled=build(row(text.slice(0,i),part("outside",row(part("part",text.slice(i,j)))),text.slice(j)));
      assert.equal(labeled.width,plain.width);
      assert.deepEqual(labeled.marks.map(m=>m.x),plain.marks.map(m=>m.x));
      assert.equal(labeled.marks.filter(m=>m.occurrence?.startsWith("part::")).length,j-i);
    }
    const named=build(row(...[...text].map((glyph,i)=>({occurrence:"slot."+i,glyph}))));
    assert.equal(plain.width,named.width);
  }
});
test("held space survives cancellation and releases the root, scripts and sentence together",()=>{
  const {full,held,end,sample}=reservation();
  assert.equal(full.width,held.width);
  assert.ok(full.width>end.width);
  assert.equal(held.marks.length,full.marks.length-4);
  const at=(t:number)=>sample(t).marks.filter(m=>m.size>0);
  const vacancy=sample(.31);
  assert.equal(vacancy.remove,1);
  assert.equal(vacancy.unit,0);
  assert.equal(vacancy.width,full.width);
  const fixed=at(0).find(m=>m.symbol==="=")!;
  for(let k=0;k<=100;k++){
    const marks=at(k/100),bar=marks.find(m=>m.symbol==="fraction bar")!,roof=marks.find(m=>m.symbol==="radical roof")!;
    assert.equal(bar.kind,"rule");assert.equal(roof.kind,"rule");
    assert.ok(Math.abs((roof.width-bar.width)-.05)<1e-9);
    assert.equal(marks.find(m=>m.symbol==="=")!.x,fixed.x);
    const tail=marks.filter(m=>m.roles[0]==="tail");
    assert.ok(Math.abs(tail[1]!.x-tail[0]!.x-(full.marks.at(-1)!.x-full.marks.at(-2)!.x))<1e-9);
    assert.ok(Math.abs(roof.x-bar.x)<1e-9);
  }
  for(const [box,t] of [[full,0],[end,1]] as const)
    for(const m of box.marks){
      const match=at(t).find(n=>n.occurrence===m.occurrence)!;
      assert.ok(Math.abs(m.x-match.x)+Math.abs(m.y-match.y)+Math.abs(m.size-match.size)<1e-9);
    }
});
