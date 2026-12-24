import {strict as assert} from "node:assert";
import {test} from "node:test";
import {MatrixProductGap} from "../src/math/matrix-product.ts";
import {blocks,fold,groups,partition,value} from "../src/experiments/math-layout/night/block-model.ts";
import {edit,product} from "../src/experiments/math-layout/night/matrix-example.ts";

test("two partitions of the shared dimension reconstitute every product by reference",()=>{
  for(const cut of [1,2]){
    const split=partition(cut,cut);
    for(const [index,cell] of product.cells.entries()){
      const terms=split.flatMap(part=>part.contributions[index]!.pairs);
      assert.equal(terms.length,3);
      terms.forEach((pair,k)=>assert.equal(pair,cell.dot.pairs[k]));
      assert.equal(split.reduce((acc,b)=>acc+b.contributions[index]!.sum,0),value(cell.result));
    }
    for(const group of split){
      assert.equal(group.columns.length,group.rows.length);
      group.columns.forEach((column,k)=>{
        assert.equal(column,product.leftParts.column(column.index));
        assert.equal(group.rows[k],product.rightParts.row(column.index));
      });
    }
  }
  assert.deepEqual(blocks.map(b=>b.contributions.map(c=>c.sum)),[[1,2,0,-1,1,6],[8,0,-2,4,0,-1]]);
  for(const args of [[1,2],[2,1],[0,0],[1.5,1.5],[3,3],[2,NaN]])assert.throws(()=>partition(args[0]!,args[1]!),MatrixProductGap);
});

test("grouping by rows, columns and blocks keeps the same overlapping entries and opens just the final pair",()=>{
  for(const side of ["A","B"] as const) for(const mode of ["rows","columns","blocks"] as const){
    const lens=groups(side,mode);
    const all=lens.flatMap(g=>g.entries);
    assert.equal(new Set(all).size,all.length);
    for(const entry of (side==="A"?product.left:product.right).rows.flat())assert.ok(all.includes(entry));
    if(side==="A")assert.equal(lens.find(x=>x.entries.includes(edit))!.name,
      mode==="rows"?"R₂":mode==="columns"?"C₃":"A₂");
  }
  assert.equal(fold(.8).amount(0),1);
  assert.equal(fold(.8).amount(1),0);
  assert.equal(fold(1).amount(0),0);
  for(let i=0;i<=1000;i++)for(const j of [0,1,2]){
    const f=fold(i/1000).amount(j);
    assert.ok(f>=0&&f<=1);
  }
  assert.throws(()=>fold(-.1),MatrixProductGap);
});
