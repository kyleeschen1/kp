import test from "node:test";
import assert from "node:assert/strict";
import {parseSum,measures,polynomial,compileExchanges} from "../src/experiments/math-layout/studies/build-exchanges.ts";
import {sampleExchange,byMetrics,checkedPositions} from "../src/experiments/math-layout/studies/exchanges.ts";

test("28 adjacent exchanges preserve every term, sum, plus and baseline",()=>{
  const packet=compileExchanges();
  const {book,positions}=packet;
  assert.equal(book.moves.length,28);
  assert.equal(positions.length,29);
  assert.equal(new Set(book.items.flatMap(i=>i.marks.map(m=>m.id))).size,25);
  for(const [k,order] of book.orders.entries()){
    assert.equal(order.length,15);
    const previous=book.orders[k-1];
    if(previous){
      const j=book.moves[k-1]!;
      assert.equal(previous.indexOf(j.right)-previous.indexOf(j.left),2);
      assert.deepEqual(order,previous.map(t=>t===j.left?j.right:t===j.right?j.left:t));
    }
    const components=order.filter((_,i)=>!(i%2));
    assert.deepEqual(order.filter((_,i)=>i%2),[8,9,10,11,12,13,14]);
    const ink=sampleExchange(packet,k/28);
    assert.deepEqual(ink.points,positions[k]);
    for(const x of [-2,-.5,0,1,2]){
      const value=components.reduce((sum,i)=>sum+[1,2,1,3,1,4,1,2][i]!*x**i,0);
      assert.equal(value,1+2*x+x*x+3*x**3+x**4+4*x**5+x**6+2*x**7);
    }
  }
  assert.deepEqual(book.orders.at(-1)!.filter((_,i)=>!(i%2)),[7,6,5,4,3,2,1,0]);
  assert.throws(()=>parseSum("1+x+x+x^3+x^4+x^5+x^6+x^7"),/degrees/);
  assert.throws(()=>parseSum(polynomial.replace("+3x","-3x")),/positive|degrees/);
  assert.throws(()=>sampleExchange(packet,Infinity),/point/);
  const corrupt=structuredClone(positions);
  corrupt[7]![4]!.x+=.1;
  assert.throws(()=>checkedPositions(book,corrupt),/aligned/);
});

test("immediate seek and continuous travel agree and the moving boxes clear every neighbor",()=>{
  for(const source of [polynomial,polynomial.replace("2x^7","132x^7")]){
    const book=measures(parseSum(source));
    const positions=checkedPositions(book,byMetrics(book));
    const packet={book,positions};
    for(let t=0;t<=2800;t++){
      const frame=sampleExchange(packet,t/2800);
      const before=positions[frame.i]!,after=positions[frame.i+1]!;
      for(const [j,p] of frame.points.entries()){
        const item=book.items[j]!;
        if(j!==frame.left&&j!==frame.right&&before[j]!.x===after[j]!.x)assert.deepEqual(p,before[j]);
        for(let k=0;k<j;k++){
          const other=book.items[k]!,q=frame.points[k]!;
          const apart=p.x>=q.x+other.width||q.x>=p.x+item.width||
            p.y-item.rise>=q.y+other.depth||q.y-other.rise>=p.y+item.depth;
          assert.ok(apart,"Contact at "+t+" between "+item.label+" and "+other.label);
        }
      }
    }
    const saved=sampleExchange(packet,.478);
    for(const p of [1,.336,.25,.8,0])sampleExchange(packet,p);
    assert.deepEqual(sampleExchange(packet,.478),saved);
  }
});
