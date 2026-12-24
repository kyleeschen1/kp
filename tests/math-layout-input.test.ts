import test from "node:test";
import assert from "node:assert/strict";
import {tokenizeLatex} from "../src/math/latex-tokenizer.ts";
import {compileExpression} from "../src/math/expression.ts";
import {tex} from "../src/experiments/math-layout/cases.ts";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {mathML} from "../src/experiments/math-layout/face/reading.ts";
import {energyTerms,storedEnergy} from "../src/experiments/math-layout/course/energy.ts";
import {examples,inspect,type Convention} from "../src/experiments/math-layout/latex/macros.ts";
import {readFormula} from "../src/experiments/math-layout/latex/meaning.ts";
import {addressOf,sourceText,projectMath} from "../src/experiments/math-layout/latex/projection.ts";
import {importedStep} from "../src/experiments/math-layout/latex/rewrite.ts";
import {parseSum,polynomial} from "../src/experiments/math-layout/studies/build-exchanges.ts";

const raw=String.raw;
function read(s:string,mode:Convention="open"){
  const r=inspect(s,mode);
  assert.equal(r.kind,"inspected",s);
  assert.equal(r.formula.source,s);
  return r;
}
function scalar(s:string,mode:Convention="open"){
  const value=read(s,mode).formula.value;
  assert.equal(value.kind,"scalar-expression");
  return value.expression;
}

test("two characters of source give one explicit thin space without inventing a factor",()=>{
  const s=raw`a\,b`,a=read(s);
  assert.deepEqual(tokenizeLatex(s,"notation")[1],{kind:"separator",value:"\\,",offset:1});
  assert.throws(()=>tokenizeLatex(s));
  assert.deepEqual(a.spaces,[{start:1,end:3,join:3}]);
  assert.deepEqual(scalar(s),scalar("ab"));
  assert.deepEqual(a.links.map(l=>[l.label,l.object,addressOf(l.at)]),
    [["a","free.a","source.0.1"],["b","free.b","source.3.4"]]);
  const plus=typeset(a.notation),plain=typeset(read("ab").notation);
  assert.equal(plus.marks.length,plain.marks.length);
  assert.ok(Math.abs(plus.width-plain.width-3/18)<1e-12);
  assert.equal(plus.marks[0]!.x,plain.marks[0]!.x);
  assert.ok(Math.abs(plus.marks[1]!.x-plain.marks[1]!.x-3/18)<1e-12);
  for(const base of ["x+y","x-y","x=y",raw`x\cdot y`]){
    const op=base.slice(1,-1);
    const spaced=read(raw`x\,`+op+raw`\,y`);
    assert.ok(Math.abs(typeset(spaced.notation).width-typeset(read(base).notation).width-6/18)<1e-12);
  }
});

test("spaces survive scripts, derivatives and nested binders at their actual row joins",()=>{
  for(const source of [
    raw`P\,T+V\,V+V\,b`,raw`x\,\,y^2`,raw`-\,x`,raw`\sin\,(x)`,raw`\sqrt{x\,y}`,raw`x^{a\,b}`,
    raw`\lim_{x\,\to\,0^-}\,x`,raw`\frac{d}{d\,x}\,(x+1)^2`,
    raw`\frac{\partial^2\,u}{\partial\,x\,\partial\,y}`,raw`\sum_{i\,=\,1}^n\,i\,x+i`,
    raw`\int_0^x\,k\,x\,d\,x`,raw`\int\,dx`,raw`\int x\,\,\mathrm{d}x`,
    raw`\int_{0}^{x}\int_0^x x\,dx\,dx+x`,raw`\begin{bmatrix}k\,x & y \\ 1 & x\,y\end{bmatrix}`
  ]){
    const a=read(source);
    const offsets=[...source.matchAll(/\\,/g)].map(m=>m.index);
    assert.deepEqual(a.spaces.map(v=>v.start),offsets,source);
    assert.equal((tex(a.notation).match(/\\,/g)??[]).length,offsets.length,source);
    assert.equal((mathML(a.notation).match(/<mspace /g)??[]).length,offsets.length,source);
    assert.equal(tex(a.notation),tex(projectMath(a.formula.written,false)));
    assert.equal(typeset(a.notation).width,typeset(projectMath(a.formula.written,false)).width);
    for(const gap of a.spaces)assert.equal(sourceText(source,gap),raw`\,`);
  }
  const implied=read(raw`\int x dx`),specified=read(raw`\int x\,dx`);
  assert.equal(implied.spaces.length,0);
  assert.equal(specified.spaces.length,1);
  assert.equal(tex(implied.notation),tex(specified.notation));
  const nested=read(raw`\int_0^x \int_0^x x\,dx\,dx+x`);
  const names=nested.formula.symbols;
  assert.equal(names[1]!.binder,names[4]!.written);
  assert.equal(names[2]!.binder,names[3]!.written);
  assert.equal(names[0]!.role,"free");assert.equal(names[5]!.role,"free");
});

test("explicit spacing never resolves an open call, loses its domain, or licenses an unbound motion",()=>{
  const expr=raw`f\,(x)^2`;
  assert.equal(read(expr).ambiguous,true);
  assert.equal(compileExpression(scalar(expr,"sin"))({x:2}),Math.sin(2)**2);
  assert.equal(compileExpression(scalar(expr,"factor"))({x:2,f:3}),12);
  assert.match(read(raw`\sqrt{x\,y}`).notes.join(" "),/nonnegative/);
  assert.match(read(raw`\ln\,(x)`).notes.join(" "),/positive/);
  assert.match(read(raw`0\,/x`).notes.join(" "),/nonzero/);
  assert.equal(scalar("0/x").kind,"divide");
  const s=raw`y=\frac{a\,(b+c)}{d+1}+z`;
  const r=readFormula(s);
  assert.equal(r.kind,"read");
  const step=importedStep(r);
  assert.equal(step.kind,"unavailable");
  assert.equal(sourceText(s,step.at),raw`\,`);
  assert.throws(()=>parseSum(polynomial.replace("2x",raw`2\,x`)),/uniform spacing/);
});

test("direct spring input, an alias and expanded writing agree after a round trip",()=>{
  for(const s of ["U",raw`\elastic{k}{s}`,raw`\frac{k\,x^2}{2}`]){
    const a=read(s);
    assert.equal(a.direct?.id,energyTerms.elastic.id);
    assert.deepEqual(scalar(s),storedEnergy.elastic.expression);
    assert.equal(read(a.expanded).direct?.id,a.direct.id);
    assert.ok(a.notes.includes(energyTerms.elastic.condition));
  }
  for(const s of [raw`\sin{x+y}+\elastic{k}{s}`,raw`{x+y}^2+\kinetic{m}{v}\,+\,\elastic{k}{x}`]){
    const a=read(s);
    assert.ok(!/\\elastic|\\kinetic/.test(a.expanded));
    assert.deepEqual(scalar(a.expanded),scalar(s));
    assert.equal(read(a.expanded).expanded,a.expanded);
  }
  for(const [,,source] of examples){
    const first=read(source);
    const second=read(first.expanded);
    assert.equal(second.expanded,first.expanded);
    assert.equal(second.direct?.id,first.direct?.id);
    assert.equal(second.ambiguous,first.ambiguous);
    assert.equal(second.formula.value.kind,first.formula.value.kind);
  }
});

test("unplaced or excessive spaces get a located repair rather than disappearing",()=>{
  for(const input of [raw`\,a`,raw`a\,`,raw`x\,^2`,raw`x^\,2`,raw`\frac\,{x}{y}`,raw`\elastic{k}\,{x}`]){
    const r=inspect(input,"open");
    assert.equal(r.kind,"repair",input);
    assert.equal(input.slice(r.start,r.end),raw`\,`,input);
  }
  const bad=readFormula("x"+"\\,".repeat(382)+"y");
  assert.equal(bad.kind,"repair");
  assert.equal(bad.offset,765);
});
