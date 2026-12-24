import test from "node:test";
import assert from "node:assert/strict";
import { createKpScalarParameter } from "../src/math/typed-semantic-math.ts";
import { energyTerms,quantities,storedEnergy } from "../src/experiments/math-layout/course/energy.ts";
import { relations } from "../src/experiments/math-layout/course/spring-math.ts";
import { tex } from "../src/experiments/math-layout/cases.ts";
import { examples,inspect,vocabulary } from "../src/experiments/math-layout/latex/macros.ts";
import { readNotation } from "../src/experiments/math-layout/latex/notation.ts";
import { addressOf,sourceText } from "../src/experiments/math-layout/latex/projection.ts";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";

function read(source:string){
  const r=inspect(source,"open");
  assert.equal(r.kind,"inspected",source);
  return r;
}
test("a bounded expansion and a direct spring object match at each input and at their sum",()=>{
  for(const name of ["elastic","kinetic"] as const){
    const term=energyTerms[name];
    const s="\\"+name+"{"+term.factor.name+"}{"+term.squared.name+"}";
    const r=read(s);
    assert.equal(r.direct?.id,term.id);
    assert.equal(r.formula.value.kind,"scalar-expression");
    assert.deepEqual(r.formula.value.expression,storedEnergy[name].expression);
    assert.deepEqual(r.formula.symbols.map(n=>n.declaration?.value),[term.factor,term.squared]);
    assert.equal(sourceText(s,r.links[0]!.at),"\\"+name);
    const marks=typeset(r.notation).marks;
    const role=addressOf(r.links[0]!.at);
    assert.equal(marks.filter(m=>m.roles.includes(role)).length,5);
    assert.equal(marks.find(m=>m.symbol===term.factor.name)?.roles.length,2);
    assert.equal(tex(r.notation),tex(r.direct!.notation));
  }
  const sum=read(String.raw`\kinetic{m}{v}+\elastic{k}{x}`);
  assert.equal(sum.formula.value.kind,"scalar-expression");
  assert.deepEqual(sum.formula.value.expression,relations.energy.right);
  assert.equal(sum.direct?.id,"spring.energy");
  for(const s of ["U",String.raw`\elastic{k}{s}`,String.raw`\frac{kx^2}{2}`])
    assert.equal(read(s).direct?.id,"spring.elastic");
  assert.equal(read(String.raw`\frac{kx^3}{2}`).direct,undefined);
  assert.equal(read("U+U").formula.symbols[1]?.declaration?.value,storedEnergy.elastic);
});
test("wrong units, shadowed spellings, impostors and arbitrary macro programs do not resolve",()=>{
  for(const input of [String.raw`\elastic{x}{k}`,String.raw`\elastic{m}{x}`,String.raw`\elastic{k}{x+1}`,
    String.raw`\int_0^1 \elastic{k}{x}\,dx`,String.raw`\def\elastic#1{#1}`,String.raw`\elastic{k}`,
    String.raw`\kinetic{m}{x}`,String.raw`\kinetic{m}{\elastic{k}{x}}`])
    assert.equal(inspect(input,"open").kind,"repair",input);
  const fake=createKpScalarParameter({id:quantities.k.id,name:"y"});
  const r=readNotation(String.raw`\elastic{k}{x}`,vocabulary("open").set("k",{role:"different quantity",value:fake}));
  assert.equal(r.kind,"read");
  assert.equal(r.resolution.kind,"conflict");
  assert.equal(r.value.kind,"symbolic");
});
test("all examples measure real ink, including local and free occurrences in one expression",()=>{
  for(const [,title,s] of examples){
    const r=read(s);
    assert.ok(typeset(r.notation).marks.length,title);
    const variables=r.links.filter(l=>l.label==="x");
    if(title==="Accumulating energy"){
      assert.equal(variables[0]?.object,"spring.x");
      assert.equal(variables[1]?.object,variables[2]?.object);
      assert.notEqual(variables[0]?.object,variables[2]?.object);
    }
  }
});
