import test from "node:test";
import assert from "node:assert/strict";
import {cellsIn,kpPositions,lengths,prepareTable,tableContent,tableFrame,views} from "../src/experiments/math-layout/night/vacancy-model.ts";

test("unequal cells share one baseline per row and the fraction belongs to one content box",()=>{
  const cells=tableContent();
  assert.equal(cells.find(c=>c.id==="row.1.3")!.box.marks.length,5);
  for(const width of [240,311.5,472,642]){
    const size=lengths(width);
    for(const view of views){
      const places=kpPositions(cells,view,size);
      const baseline=new Map<number,number>();
      for(const cell of cellsIn(cells,view)){
        const {x,y}=places.get(cell.id)!;
        const b=y+size.em*cell.box.rise;
        assert.ok(x>=0&&x+size.em*cell.box.width<=width);
        assert.ok(y>=size.top&&b+cell.box.depth*size.em<=size.height);
        assert.ok(Math.abs((baseline.get(cell.line)??b)-b)<1e-8);
        baseline.set(cell.line,b);
      }
    }
  }
});

test("the row keeps its allocation on lift and is returned only after reopening",()=>{
  const cells=tableContent(),size=lengths(455);
  const pos=(view:Parameters<typeof kpPositions>[1])=>kpPositions(cells,view,size);
  const placed={original:pos("original"),insert:pos("insert"),closed:pos("closed"),transpose:pos("transpose")};
  const state=prepareTable(cells,size,placed);
  const sample=(p:number)=>tableFrame(state,p);
  assert.equal(sample(0).poses.filter(t=>t.scale===0).length,3);
  assert.equal(sample(.4).slot,1);
  assert.equal(sample(.6).slot,0);
  assert.deepEqual(sample(.2),sample(.8));
  assert.deepEqual(sample(.4),sample(.7));
  for(const [i,cell]of cells.entries()){
    if(cell.row!==1)assert.deepEqual(sample(.2).poses[i],sample(.4).poses[i]);
    else {
      assert.deepEqual(sample(.4).poses[i],sample(.6).poses[i]);
      assert.ok(sample(.4).poses[i]!.carried);
    }
    assert.deepEqual(sample(1).poses[i],{...placed.transpose.get(cell.id),scale:1,carried:false});
  }
  assert.throws(()=>prepareTable(cells,size,{...placed,insert:new Map()}));
  assert.throws(()=>sample(1.1));
});
