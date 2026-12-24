import test from "node:test";
import assert from "node:assert/strict";
import { calculusTable,rules } from "../src/experiments/math-layout/course/calculus-table.ts";
import { checkReference,selectedRow } from "../src/experiments/math-layout/course/reference.ts";
import { backward,forward,match,variants } from "../src/experiments/math-layout/course/chain-example.ts";
import { pieceTracks } from "../src/experiments/math-layout/course/piece-tracks.ts";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";

test("reversing the calculus reference keeps each primitive, derivative and exception paired",()=>{
  const d=checkReference(calculusTable()),p=checkReference(calculusTable(true));
  assert.equal(d.rows.length,8);
  for(const r of d.rows){
    const back=selectedRow(p,r.id);
    assert.deepEqual([back.cells[1],back.cells[0],back.cells[2]],r.cells);
    const cell=r.cells[r.recall.column]!;
    assert.ok(typeof cell!=="string");
    assert.ok(typeset(cell.math).marks.some(m=>m.roles.includes(r.recall.role!)),r.id);
    const rule=rules.find(k=>k.id===r.id)!;
    assert.ok(rule.trap[1].length>30);
  }
  const row=d.rows[0]!;
  assert.throws(()=>checkReference({...d,rows:[row,row]}));
  assert.throws(()=>checkReference({...d,rows:[{...row,cells:[]}]}));
  assert.throws(()=>checkReference({...d,rows:[{...row,recall:{...row.recall,column:2}}]}));
  assert.throws(()=>selectedRow(p,"no-rule"));
});
test("the reverse chain rule accounts for a factor, a constant multiple and a separate remainder",()=>{
  for(const [id] of variants){
    const m=match(id);
    for(const x of [-3,-2.5,-.25,0,.375,1,2,6]){
      const rate=(m.matched(x+1e-6)-m.matched(x-1e-6))/2e-6;
      assert.ok(Math.abs(rate+m.remainder(x)-m.integrand(x))<1e-7);
    }
  }
  assert.equal(match("extra").rest,1);
  assert.equal(match("scaled").scale,.5);
  assert.equal(match("exact").rest,0);
  assert.throws(()=>match("mystery"));
  for(const proof of [forward,...variants.map(([id])=>backward(id))]){
    const p=pieceTracks(proof);
    for(let tick=0;tick<=600;tick++){
      const poses=p.sample(tick/600),ink=poses.filter(m=>m.opacity>0);
      assert.ok(ink.every(m=>Number.isFinite(m.x+m.y+m.sx+m.sy)));
      if(proof.id.endsWith(".extra")&&tick>=150)assert.equal(ink.filter(m=>m.part==="remaining").length,2);
      const i=tick/600*proof.moves.length;
      if(Number.isInteger(i))assert.equal(ink.length,p.states[i]!.marks.size);
    }
  }
});
