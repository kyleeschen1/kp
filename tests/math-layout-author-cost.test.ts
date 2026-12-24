import test from "node:test";
import assert from "node:assert/strict";
import {compileExpression} from "../src/math/expression.ts";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {cases,tex} from "../src/experiments/math-layout/cases.ts";
import {makeFractionStep,verifyNumerator} from "../src/experiments/math-layout/distribution.ts";
import {directEquation} from "../src/experiments/math-layout/night/equation.ts";
import {readFormula,lesson} from "../src/experiments/math-layout/latex/meaning.ts";
import {prepareFormula,revisedInput as newInput,revisedNames as names} from "../src/experiments/math-layout/prepared-formula.ts";
import {importedStep} from "../src/experiments/math-layout/latex/rewrite.ts";
import type {Span} from "../src/experiments/math-layout/latex/written.ts";
import {project,sourceText} from "../src/experiments/math-layout/latex/projection.ts";
import {LayoutGap,layout} from "../src/experiments/math-layout/layout.ts";
import {sampleSlot,slotPlan} from "../src/experiments/math-layout/slot-motion.ts";

type Verified=Extract<ReturnType<typeof importedStep>,{kind:"verified"}>;

test("a second author changes three operand positions without editing the fraction's motion",t=>{
  const direct=makeFractionStep("f","u","u");
  const typed=directEquation(direct);
  const formula=readFormula(newInput,names);
  assert.equal(formula.kind,"read");
  assert.equal(formula.value.kind,"typed-equation");
  const imported=importedStep(formula);
  assert.equal(imported.kind,"verified");
  assert.deepEqual(imported.step,direct);
  assert.deepEqual(formula.value.right.expression,typed.source.right.expression);
  assert.deepEqual(typed,imported.comparison);
  assert.equal(imported.condition.excluded,-1);
  const common=direct.source.factors[0], terms=direct.source.factors[1].terms;
  const {targets}=verifyNumerator(direct.bindings,direct);
  assert.equal(new Set(terms.map(s=>s.id)).size,2);
  assert.equal(new Set(imported.descendants.map(d=>d.id)).size,2);
  for(const [i,term] of terms.entries()){
    const occurrence:Span=imported.spans.get(term.id)!;
    assert.equal(occurrence.start,10+2*i);
    assert.equal(sourceText(newInput,occurrence),"u");
    assert.deepEqual(targets.get(term.id),[direct.target.terms[i]!.factors[1].id]);
    const copy:Verified["descendants"][number]=imported.descendants[i]!;
    assert.equal(copy.source,common.id);
    assert.equal(copy.span.start,8);
    assert.equal(copy.id,direct.target.terms[i]!.factors[0].id);
  }
  for(const side of [typed.source,typed.target]){
    const evaluate=compileExpression(side.right.expression);
    for(const f of [-2,0,3])for(const u of [2,0,-1])for(const d of [-3,0,1]){
      assert.equal(evaluate({f,u,d,z:4}),2*f*u/(d+1)+4);
    }
  }
  const before=tex(cases[0]!.notation);
  assert.equal(newInput.length,22);
  assert.equal(before.length,newInput.length);
  assert.equal([...newInput].filter((c,i)=>c!==before[i]).length,3);
  assert.equal(Object.keys(direct.bindings).length,8);
  for(const display of [true,false]){
    const base=slotPlan(display),a=slotPlan(display,direct),b=slotPlan(display,imported.step);
    assert.notEqual(base.box.width,a.box.width);
    assert.deepEqual(a,b);
    assert.equal(a.tracks.length,15);
    const changed=a.tracks.filter((track,i)=>track.m.x!==base.tracks[i]!.m.x).length;
    t.diagnostic(JSON.stringify({display,old:base.box.width,width:a.box.width,changed,tracks:a.tracks.length}));
    for(let i=0;i<=1000;i++)assert.deepEqual(sampleSlot(a,i/1000),sampleSlot(b,i/1000));
  }
});
test("authoring must stop at an open name, a different meaning or a missing ink binding",()=>{
  const unresolved=readFormula(newInput);
  assert.equal(unresolved.kind,"read");
  assert.equal(unresolved.value.kind,"symbolic");
  assert.equal(unresolved.value.at.start,8);
  assert.equal(importedStep(unresolved).kind,"unavailable");
  const fn=readFormula(newInput,new Map(lesson).set("f",{role:"sine",value:{kind:"unary",name:"sin"}}));
  assert.equal(fn.kind,"read");
  assert.equal(fn.value.kind,"typed-equation");
  const refusal=importedStep(fn);
  assert.equal(refusal.kind,"unavailable");
  assert.equal(refusal.at.start,8);
  assert.match(refusal.expected,/function applied/);
  const dot=readFormula(newInput.replace("f(","f\\cdot("));
  assert.equal(dot.kind,"read");
  assert.equal(dot.value.kind,"typed-equation");
  assert.equal(importedStep(dot).kind,"unavailable");
  assert.throws(()=>project(dot.written),LayoutGap);
  assert.throws(()=>makeFractionStep("rate","u","u"),LayoutGap);
  const more=readFormula(newInput.replace("u+u","u+u+v"),names);
  assert.equal(more.kind,"read");
  assert.equal(more.value.kind,"typed-equation");
  assert.equal(importedStep(more).kind,"unavailable");
});

test("the independent font uses measured glyphs for both checked plans and stops outside the sample",()=>{
  const font=readFileSync("src/assets/fonts/kp-new-computer-modern-mono-regular.woff");
  // A new face or a regenerated subset needs its actual outlines remeasured.
  assert.equal(createHash("sha256").update(font).digest("hex"),"5172e672b8a9b5e6b4ffa636198d8200ef36951d5d2269967a4f59d4cdd94d3c");
  const control=prepareFormula("original"),other=prepareFormula("repeated");
  assert.equal(control.original.text,tex(cases[0]!.notation));
  assert.equal(other.expanded.text,String.raw`y=\frac{fu+fu}{d+1}+z`);
  for(const fixture of [control,other]){
    const step=fixture===control?makeFractionStep("a","b","c"):makeFractionStep("f","u","u");
    const direct=slotPlan(true,step,"KP-Mono");
    assert.deepEqual(fixture.plan,direct);
    assert.equal(direct.tracks.length,15);
    assert.notEqual(direct.box.width,slotPlan(true,step).box.width);
    assert.equal(direct.copy.height,fixture===control?.446:.617);
    for(const {m,end} of direct.tracks){
      for(const mark of [m,end])if(mark){
        if(mark.kind==="glyph")assert.equal(mark.face,"KP-Mono");
        else assert.equal(mark.y,-.306);
      }
    }
    const trackIds=fixture.products.map(({track})=>direct.tracks[track]!.end!.occurrence);
    assert.deepEqual(trackIds,directEquation(step).intent.targetEntityIds);
    assert.match(fixture.expanded.math,/<mfrac>/);
    assert.match(fixture.original.math,/<mo>\(<\/mo>/);
    const data=JSON.parse(JSON.stringify(fixture.plan));
    for(let i=0;i<=1000;i++)assert.deepEqual(sampleSlot(data,i/1000),sampleSlot(direct,i/1000));
  }
  assert.throws(()=>slotPlan(true,makeFractionStep("W","b","c"),"KP-Mono"),/No measured/);
  assert.throws(()=>layout({root:"1"},"display","test","KP-Mono"),LayoutGap);
});
