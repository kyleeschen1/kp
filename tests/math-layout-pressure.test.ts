import { test } from "node:test";
import assert from "node:assert/strict";
import { compileExpression,differentiate,multiply,power,variable } from "../src/math/expression.ts";
import { tex } from "../src/experiments/math-layout/cases.ts";
import { pieceTracks } from "../src/experiments/math-layout/course/piece-tracks.ts";
import { checkedGrid,dimensions,monomial,participates,scopes } from "../src/experiments/math-layout/course/power-grid.ts";

test("all 256 monomials agree with symbolic partial differentiation including zeros",()=>{
  for(let m=1;m<=16;m++)for(let n=2;n<=17;n++){
    const proof=monomial({m,n});
    const actual=compileExpression(differentiate(multiply(power(variable("x"),n),power(variable("y"),m)),"x"));
    assert.equal(tex(proof.steps[0]!.notation),`x^{${n}}y^{${m}}`);
    assert.equal(tex(proof.steps[1]!.notation),`${n}x^{${n}-1}y^{${m}}`);
    assert.equal(tex(proof.steps[2]!.notation),`${n}x^{${n-1}}y^{${m}}`);
    for(const x of [-.5,0,1.5])for(const y of [-1,0,2])
      assert.ok(Math.abs(actual({x,y})-n*x**(n-1)*y**m)<1e-10);
    const path=pieceTracks(proof);
    for(const i of [0,1,2]){
      const pose=path.sample(i/2).filter(p=>p.opacity>0);
      const state=path.states[i]!;
      assert.equal(pose.length,state.marks.size);
      for(const p of pose){
        const target=state.marks.get(p.key)!.mark;
        assert.ok(Math.abs(target.x-p.x)<1e-9&&Math.abs(target.y-p.y)<1e-9);
      }
    }
  }
});
test("select only the requested entries and reject invalid or absent coordinates",()=>{
  for(const size of dimensions)for(const scope of scopes){
    const grid=checkedGrid(size,scope,size,size+1);
    let hits=0;
    for(let m=1;m<=size;m++)for(let n=2;n<=size+1;n++)if(participates(grid,{m,n}))hits++;
    assert.equal(hits,scope==="all"?size*size:scope==="cell"?1:size);
  }
  assert.throws(()=>checkedGrid(32,"row",1,2));
  assert.throws(()=>checkedGrid(4,"column",1,2));
  for(const [m,n] of [[-1,2],[4,6],[5,2],[1.5,2],[0,1],[2,NaN]] as const)
    assert.throws(()=>checkedGrid(4,"cell",m,n));
});
