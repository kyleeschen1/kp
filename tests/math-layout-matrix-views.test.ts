import test from "node:test";
import assert from "node:assert/strict";
import {choose,initial,readMatrix} from "../src/experiments/math-layout/studies/matrix-model.ts";
import {MatrixProductGap} from "../src/math/matrix-product.ts";
import {product} from "../src/experiments/math-layout/night/matrix-example.ts";

test("row, column, partition and stack preserve all 18 terms through both edits and both cuts",()=>{
  for(const edit of [0,1] as const)for(const weight of [0,1] as const)for(const cut of [1,2]){
    const A=[[1,0,2],[-1,3,edit?3:1]],B=[[1,2,0],[0,1,2],[4,weight,-1]];
    for(const cell of product.cells)for(let k=0;k<3;k++){
      const i=cell.rowIndex,j=cell.columnIndex;
      const m=readMatrix({i,k,j},cut,cut,edit,weight);
      assert.equal(m.pair,cell.dot.pairs[k]);
      assert.equal(m.layers.filter(l=>l.exact).length,1);
      assert.equal(m.layers.filter(l=>l.inDot&&l.inLayer)[0]!.term.pair,m.pair);
      const expected=A[i]!.map((x,a)=>x*B[a]![j]!);
      assert.deepEqual(m.values.map(n=>n||0),expected.map(n=>n||0));
      assert.equal(m.sum,expected.reduce((a,b)=>a+b,0));
      assert.equal(m.partials[0]!.sum,expected.slice(0,cut).reduce((a,b)=>a+b,0));
      assert.equal(m.effect.role,!i?"outside":j===1&&!weight?"zero":"responsive");
      assert.equal(m.effect.delta,(i?2*edit*B[2]![j]!:0)||0);
    }
  }
  assert.deepEqual(choose("A",0,1,initial),{i:0,k:1,j:1});
  assert.deepEqual(choose("B",1,0,initial),{i:1,k:1,j:0});
  assert.deepEqual(choose("C",0,2,initial),{i:0,k:2,j:2});
  assert.throws(()=>choose("A",2,1,initial),MatrixProductGap);
  for(const [a,b] of [[2,1],[1,2],[0,0],[3,3]])assert.throws(()=>readMatrix(initial,a!,b!,0,0),MatrixProductGap);
});
