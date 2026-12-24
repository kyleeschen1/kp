import {strict as assert} from "node:assert";
import test from "node:test";
import {existsSync} from "node:fs";
import {records,commission,key,routes} from "../src/experiments/math-layout/night/example-records.ts";
import {apply,answer,identity} from "../src/experiments/math-layout/night/inverse-example.ts";
import {add,compileGradient,constant,differentiate,multiply,power,variable} from "../src/math/expression.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("a teacher can commission a verified inverse, failure and transfer without determinants",()=>{
  const r=records.inverse,{A,B,compositions,singular,sensitive}=r.evidence;
  for(const route of routes.inverse.keys()){
    const packet=commission("inverse",r.revision,route);
    assert.doesNotMatch(JSON.stringify(packet),/determinant|det\(/i);
    assert.deepEqual(packet.prerequisites,routes.inverse[route]!.needs);
    assert.equal(packet.available[0]!.href,"#evidence");
    assert.equal(packet.gaps.length,0);
    assert.equal(packet.available[1]!.href,"course.html?view=matrix-path&map=shear&input=example");
    assert.ok(!("answer" in packet.check));
  }
  assert.match(commission("inverse",r.revision,2,true).optional[0]!,/det\(A\) = 1/);
  for(const proof of [...compositions,...answer]){
    assert.deepEqual(proof.value,identity);
    assert.equal(proof.sources.flat().length,8);
  }
  assert.deepEqual(apply(A,[2,3]),[5,3]);
  assert.deepEqual(apply(B,[5,3]),[2,3]);
  assert.deepEqual(apply(singular,[1,-1]),apply(singular,[0,0]));
  assert.deepEqual(apply(sensitive,[-1,1]),[0,1/1024]);
  assert.deepEqual(key("inverse",r.revision,r.check.id).result,[[1,2],[0,1]]);
});
test("the Hessian reading resolves against the original derivatives and an independent input",()=>{
  const r=records.hessian;
  for(const q of r.evidence){
    assert.deepEqual(q.hessian,[[2,0],[0,0]]);
    assert.equal(q.sectionAtOne,q.coefficient);
  }
  assert.equal(r.roles[3].id,r.evidence[0]!.derivative);
  const f=add(multiply(constant(4),power(variable("x"),2)),multiply(constant(-3),power(variable("y"),6)));
  const gradient=compileGradient(f,["x","y"]);
  const point={x:0,y:0};
  assert.deepEqual(gradient.map(g=>g(point)||0),[0,0]);
  const {result}=key("hessian",r.revision,r.check.id);
  const hessian=["x","y"].map(v=>compileGradient(differentiate(f,v),["x","y"]).map(g=>g(point)||0));
  assert.deepEqual(result,hessian);
  assert.equal(gradient[0]!({x:1,y:0}),8);
  assert.equal(gradient[1]!({x:0,y:1}),-18);
  for(const [topic,record] of Object.entries(records)){
    assert.equal(new Set(record.roles.map(role=>role.id)).size,record.roles.length);
    assert.ok(existsSync(record.source),topic);
  }
  assert.throws(()=>key("hessian",r.revision,records.inverse.check.id),LayoutGap);
  assert.throws(()=>commission("hessian",r.revision,1,true),LayoutGap);
  assert.throws(()=>commission("inverse","stale",1),LayoutGap);
  assert.throws(()=>commission("inverse",records.inverse.revision,3),LayoutGap);
});
