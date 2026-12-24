import test from "node:test";
import assert from "node:assert/strict";
import { createKpTypedMatrixFromRows,createKpScalarParameter,defineKpTypedFunction } from "../src/math/typed-semantic-math.ts";
import { dimensions,readNotation,walk } from "../src/experiments/math-layout/latex/notation.ts";
import type { Vocabulary } from "../src/experiments/math-layout/latex/meaning.ts";
import { sourceText } from "../src/experiments/math-layout/latex/projection.ts";

function rect(id:string,r:number,c:number){
  return {role:"map",value:createKpTypedMatrixFromRows({id,rows:Array.from({length:r},(_,i)=>
    Array.from({length:c},(_,j)=>createKpScalarParameter({id:id+i+j,name:"x"})))})};
}
const env:Vocabulary=new Map([["A",rect("wide",2,3)],["B",rect("tall",3,2)],["C",rect("square",2,2)],["v",rect("column",2,1)]]);
const f=createKpScalarParameter({id:"coefficient",name:"f"});
const fn=defineKpTypedFunction({id:"identity",name:"f",parameters:[f],output:f});
function read(s:string,names:Vocabulary=env){
  const r=readNotation(s,names);
  assert.equal(r.kind,"read",s);
  return r.resolution;
}
function resolved(s:string,names:Vocabulary=env){
  const r=read(s,names);
  assert.equal(r.kind,"resolved",s);
  return r.tree;
}

test("both readings survive under a power, in a larger expression and across a repeated name",()=>{
  const s=String.raw`2f\left(x+1\right)^2+f(y)`,r=read(s);
  assert.equal(r.kind,"ambiguous");
  assert.deepEqual(r.readings.map(v=>v.head.start),[1,s.lastIndexOf("f")]);
  const first=r.readings[0]!;
  assert.equal(first.application.op,"power");
  assert.equal(first.product.op,"product");
  assert.equal(first.product.parts[1]!.op,"power");
  assert.equal(sourceText(s,first.application.parts[0]!.at),String.raw`f\left(x+1\right)`);
  assert.equal(first.application.parts[0]!.parts[0],first.product.parts[1]!.parts[0]);
  assert.equal(first.application.parts[1],first.product.parts[1]!.parts[1]);
  for(const [value,op,object] of [[f,"product",f.id],[fn,"application",fn.id]] as const){
    const tree=resolved(s,new Map(env).set("f",{role:"f",value}));
    assert.equal(walk(tree).filter(m=>m.object===object).length,2);
    assert.equal(walk(tree).some(m=>m.op===op),true);
  }
  assert.equal(read("f*x",new Map(env).set("f",{role:"map",value:fn})).kind,"conflict");
  assert.equal(resolved("f*(x)").op,"product");
  const nestedSource=(count:number)=>"f(".repeat(count)+"x"+")".repeat(count);
  assert.equal(readNotation(nestedSource(24)).kind,"repair");
  const nested=read(nestedSource(19));
  assert.equal(nested.kind,"ambiguous");
  assert.equal(nested.readings.length,19);
  assert.ok(walk(nested.tree).length<150);
});

test("composition checks the inner dimensions, transpose reverses them and inverse records an assumption",()=>{
  for(const [source,expected] of [
    ["A^T","3 × 2"],["2A(Bv)","2 × 1"],["AB","2 × 2"],["BA","3 × 3"],["v^T v","1 × 1"],
    [String.raw`\det(A A^T)`,"scalar"],["C^2+C","2 × 2"],["(AB)^{-1}","2 × 2"],
    [String.raw`\begin{bmatrix}1&2\\3&4\end{bmatrix}v`,"2 × 1"],["AB=C","2 × 2"]
  ] as const)assert.equal(dimensions(resolved(source).shape),expected,source);
  assert.equal(resolved("A^T").parts[0]!.object,"wide");
  assert.match(resolved("(AB)^{-1}").condition!,/invertible/);
  const bound=resolved(String.raw`\int_0^1 A^2\,dA`);
  assert.equal(bound.shape.kind,"scalar");
  assert.equal(walk(bound).some(m=>m.object==="wide"),false);
  assert.equal(resolved(String.raw`\sum_{A=0}^n A(x)`).op,"summation");
});

test("shape conflicts identify precisely the operator input that needs repair",()=>{
  for(const [s,at] of [
    ["A v","v"],["A+A^T","A^T"],["v^T v=1","1"],["A^{-1}","A"],[String.raw`\det A`,"A"],
    [String.raw`\sin(C)`,"(C)"],["A/B","B"],[String.raw`\begin{bmatrix}x&A\end{bmatrix}`,"A"],
    ["f(C)","f"],["A^x","x"],["C_i","i"]
  ] as const){
    const r=read(s);
    assert.equal(r.kind,"conflict",s);
    assert.equal(sourceText(s,r.at),at);
    assert.ok(r.message.length>12);
  }
  assert.equal(readNotation("A^^2",env).kind,"repair");
});
