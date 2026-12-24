import test from "node:test";
import assert from "node:assert/strict";
import { card,distinction,series } from "../src/experiments/math-layout/course/drill-catalog.ts";
import { derivativeCase } from "../src/experiments/math-layout/course/calculus-practice.ts";
import { fresh,variants } from "../src/experiments/math-layout/course/fresh.ts";
import { blank,recall } from "../src/experiments/math-layout/course/recall.ts";
import { choices } from "../src/experiments/math-layout/course/prediction.ts";
import { checkReference } from "../src/experiments/math-layout/course/reference.ts";
import { part,row } from "../src/experiments/math-layout/course/catalog.ts";
import { mathML } from "../src/experiments/math-layout/face/reading.ts";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";
import { tex } from "../src/experiments/math-layout/cases.ts";

test("remove exactly one target from both the native and drawn prompt before revealing its answer",()=>{
  const value=row("q+",{base:"x",sup:{root:part("target","734")}}),hidden=blank(value,"target");
  assert.match(tex(hidden),/⋯/);
  assert.doesNotMatch(tex(hidden),/734/);
  assert.doesNotMatch(mathML(hidden),/734/);
  assert.match(mathML(value),/734/);
  assert.throws(()=>blank(value,"missing"),/exactly/);
  assert.throws(()=>blank(row(value,value),"target"),/exactly/);
  assert.throws(()=>blank({phantom:value},"target"),/phantom/);
});
test("each table can reveal one cell or role and return to that exact explanation",()=>{
  let count=0,roleCount=0;
  for(const {table,view} of series()){
    checkReference(table);
    for(const row of table.rows){
      const drawn=card(table.id,row.id),r=recall(row);
      count++;
      if(typeof r.front==="string")assert.equal(r.front,"⋯");
      else{
        roleCount++;
        assert.match(mathML(r.front.math),/⋯/);
        assert.ok(typeset(r.front.math).marks.some(m=>m.roles.includes("blank")));
        assert.ok(!typeset(r.front.math).marks.some(m=>m.roles.includes(r.role!)));
        assert.ok(typeof r.answer!=="string"&&typeset(r.answer.math).marks.some(m=>m.roles.includes(r.role!)));
      }
      const addr=new URL(drawn.explanation(),"https://local.invalid");
      assert.equal(addr.searchParams.get("view"),view);
      assert.equal(addr.searchParams.get("row"),row.id);
      assert.equal(addr.searchParams.get("column"),String(r.column));
      assert.equal(addr.hash,"#row-explanation");
      assert.equal(new Set([0,1].map(i=>distinction(drawn,i).question)).size,2);
    }
  }
  assert.equal(count,43);assert.equal(roleCount,30);
  assert.throws(()=>card("missing","made-up"),/reference/);
  assert.throws(()=>card("rules","missing"),/rules/);
});
test("four distinct transfer checks per case have one key and explained alternatives",()=>{
  for(const {table} of series())for(const {id} of table.rows){
    const drawn=card(table.id,id),prompts=new Set<string>();
    for(let i=0;i<variants;i++){
      const f=fresh(drawn,i);
      if(f.formula)typeset(f.formula);
      prompts.add(f.item.question+" "+(f.formula?tex(f.formula):""));
      for(const item of [f.item,distinction(drawn,i)]){
        const q=choices(item,i);
        const verdicts=q.labels.map((_,j)=>q.grade(j));
        assert.equal(verdicts.filter(v=>v.right).length,1);
        assert.ok(!JSON.stringify(item).match(/NaN|Infinity/));
        assert.ok(verdicts.every(v=>v.reason&&v.explanation));
      }
    }
    assert.equal(prompts.size,variants,table.id+"."+id);
    assert.throws(()=>fresh(drawn,variants),/case/);
  }
});
test("calculus transfer verifies every numerical derivative against its primitive",()=>{
  for(const {id} of series()[0]!.table.rows)for(let i=0;i<variants;i++){
    const d=derivativeCase(id,i),h=1e-6;
    const approx=(d.f(d.x+h)-d.f(d.x-h))/(2*h);
    assert.ok(Math.abs(d.slope-approx)<1e-6,id);
    assert.ok(Math.abs(d.slope-d.distractor)>.001);
  }
});
