import {test} from "node:test";
import assert from "node:assert/strict";
import { tokenizeLatex } from "../src/math/latex-tokenizer.ts";
import { readFormula } from "../src/experiments/math-layout/latex/meaning.ts";
import { description } from "../src/experiments/math-layout/latex/calculus.ts";
import { addressOf,projectMath,sourceText } from "../src/experiments/math-layout/latex/projection.ts";
import { tex } from "../src/experiments/math-layout/cases.ts";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";

function read(source:string){
  const result=readFormula(source);
  assert.equal(result.kind,"read",source);
  const printed=projectMath(result.written);
  const geometry=typeset(printed);
  for(const ref of result.symbols){
    assert.equal(sourceText(source,ref.written),ref.written.name);
    assert.ok(geometry.marks.some(m=>m.roles.includes(addressOf(ref.written))),ref.written.name);
  }
  return result;
}

test("the variable bound by a differential is local to its integrand, including nested shadowing",()=>{
  const input=String.raw`\int_0^x \int_x^b x y \, dx + x \, \mathrm{d}x + x`;
  const r=read(input);
  const [outer,inner]=r.operations;
  assert.equal(outer?.kind,"integral");
  assert.equal(inner?.kind,"integral");
  assert.equal(sourceText(input,outer.differential),"\\mathrm{d}");
  assert.equal(sourceText(input,outer.operator),"\\int");
  assert.equal(r.symbols[0]?.role,"free");
  assert.equal(r.symbols[1]?.binder,outer.variable);
  assert.equal(r.symbols[3]?.binder,inner.variable);
  assert.equal(r.symbols[4]?.role,"free");
  assert.equal(r.symbols[5]?.role,"binding");
  assert.equal(r.symbols[6]?.binder,outer.variable);
  assert.equal(r.symbols[7]?.role,"binding");
  assert.equal(r.symbols[8]?.role,"free");
  assert.equal(outer.variable.start,input.lastIndexOf("x + x"));
  assert.equal(inner.variable.start,input.indexOf("dx")+1);
  const withD=read("\\int_a^b d\\cdot x\\,dx");
  assert.equal(withD.symbols[2]?.declaration?.role,"denominator parameter");
  assert.throws(()=>tokenizeLatex("\\,")); // Existing scalar mode stays narrow.
});

test("indefinite integration retains dependence and the original variable position",()=>{
  const a=read("\\int 2x+1\\,dx");
  assert.equal(a.value.kind,"integral");
  assert.equal(a.value,a.written);
  assert.equal(a.value.limits,undefined);
  assert.equal(a.symbols[0]?.role,"free");
  assert.equal(a.symbols[1]?.coordinate,"integration");
  assert.match(description(a.value),/free constant/);
  const one=read("\\int^b_a dx");
  assert.equal(one.value.kind,"integral");
  assert.equal(one.value.implicitOne,true);
  assert.equal(sourceText(one.source,one.value.body),"");
  assert.equal(one.value.body.kind,"number");
  assert.equal(one.value.body.literal,"1");
});

test("the limit target sees outer names and one-sided approaches preserve the arrow and side spans",()=>{
  for(const [target,side] of [["x","both"],["0^-","left"],["a^{+}","right"],["-\\infty","both"]] as const){
    const source="\\lim_{x\\to "+target+"}\\frac{\\sin x}{x}+x";
    const r=read(source),limit=r.operations[0]!;
    assert.equal(limit.kind,"limit");
    assert.equal(limit.side,side);
    assert.equal(sourceText(source,limit.arrow),"\\to");
    if(limit.sideSpan)assert.equal(sourceText(source,limit.sideSpan),target.slice(1));
    assert.equal(r.symbols.at(-1)?.role,"free");
    assert.equal(r.symbols.at(-2)?.binder,limit.variable);
    if(target==="x")assert.equal(r.symbols[1]?.role,"free");
    if(target.includes("infty"))assert.match(description(limit),/decreases without bound/);
    assert.match(tex(projectMath(r.written)),/\\lim_\{x\\to/);
  }
});

test("both derivative spellings retain their order, body and directions without pretending to evaluate them",()=>{
  const ordinary=read("\\frac{d^2}{d x^2} (x+1)^3");
  assert.equal(ordinary.value.kind,"derivative");
  assert.equal(ordinary.value.style,"ordinary");
  assert.equal(ordinary.value.form,"operator");
  assert.equal(ordinary.value.order,2);
  assert.equal(sourceText(ordinary.source,ordinary.value.body),"(x+1)^3");
  assert.equal(ordinary.symbols[0]?.coordinate,"differentiation");
  const mixed=read("\\frac{\\partial^3 f}{\\partial x^2\\partial y}");
  assert.equal(mixed.value.kind,"derivative");
  assert.equal(mixed.value.style,"partial");
  assert.equal(mixed.value.form,"quotient");
  assert.equal(mixed.value.order,3);
  assert.deepEqual(mixed.value.directions.map(d=>[d.variable.name,d.degree]),[["x",2],["y",1]]);
  assert.equal(sourceText(mixed.source,mixed.value.body),"f");
  const combination=read("\\int_0^x\\frac{d}{dt}(t^2)\\,dt");
  assert.equal(combination.value.kind,"integral");
  assert.equal(combination.symbols[1]?.binder,combination.value.variable);
  assert.equal(combination.symbols[1]?.coordinate,"differentiation");
  assert.equal(read("\\frac{d}{d\\cdot x}").value.kind,"scalar-expression");
});

test("incomplete scopes, duplicate limits and conflicting derivative conventions give precise repair sites",()=>{
  for(const input of ["\\int_0 x dx","\\int_0^1^b x dx","\\int_0^1 x","\\int x\\,\\mathrm{d}",
    "\\lim_{x0} x","\\lim_{x\\to 0^+}","\\lim_{x\\to \\infty^-}x",
    "\\frac{d^2}{dx}x","\\frac{\\partial}{dx}x","\\frac{d^0}{dx}x",
    "\\frac{d}{dx}","\\frac{d^2 f}{d x d y}","\\frac{\\partial}{\\partial}x"]){
    const r=readFormula(input);
    assert.equal(r.kind,"repair",input);
    assert.ok(r.offset>=0&&r.offset<=input.length&&r.expected);
  }
});
