import {test} from "node:test";
import {strict as assert} from "node:assert";
import {MatrixProductGap} from "../src/math/matrix-product.ts";
import {select,terms,camera,depth} from "../src/experiments/math-layout/night/depth-product.ts";

test("all eighteen entries retain both factors in a dot and an outer product",()=>{
  assert.equal(new Set(terms.map(t=>t.id)).size,18);
  for(const t of terms){
    const {dot,layer,column,row,result,selected}=select(t.i,t.k,t.j);
    assert.equal(selected,t);
    assert.equal(dot.length,3);assert.equal(layer.length,6);
    assert.equal(layer.filter(v=>dot.includes(v)).length,1);
    assert.equal(column.entries[t.i],t.pair.left);
    assert.equal(row.entries[t.j],t.pair.right);
    assert.equal(dot.reduce((n,v)=>n+v.amount,0),result);
  }
  const zero=select(1,2,1);
  assert.equal(zero.result,1);
  assert.equal(zero.selected.amount,0);
  assert.deepEqual(zero.layer.map(t=>t.amount),[8,0,-2,4,0,-1]);
  assert.throws(()=>select(1,3,0),MatrixProductGap);
  assert.throws(()=>select(2,0,0),MatrixProductGap);
});

test("the bounded camera turn keeps upright hit disks distinct and in the frame",()=>{
  for(let i=0;i<=500;i++){
    const view=camera(i/500);
    const points=terms.map(view.project);
    for(const [j,p] of points.entries()){
      const r=p.scale*depth.diameter/2;
      assert.ok(p.x>r&&p.x+r<depth.width&&p.y>r&&p.y+r<depth.height);
      for(const q of points.slice(j+1))assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>r+q.scale*depth.diameter/2);
    }
  }
  assert.throws(()=>camera(1.1),MatrixProductGap);
});
