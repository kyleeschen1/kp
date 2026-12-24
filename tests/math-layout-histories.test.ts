import test from "node:test";
import assert from "node:assert/strict";
import {accounts,clues,compare,files,history,pair,type Clue} from "../src/experiments/math-layout/night/market-histories.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("five price histories each obey their own demand and selling rule",()=>{
  assert.deepEqual(new Set(Object.keys(accounts)),new Set(files));
  for(const base of [6,9] as const)for(const account of files){
    const record=history(account,base);
    assert.equal(record.before.price,base);
    assert.equal(record.after.price,4*base/3);
    for(const o of [record.before,record.after]){
      const m=o.input;
      const marginalCost=m.cost+o.sold;
      assert.equal(o.sold+o.shortage,m.demand-o.price);
      assert.equal(o.price-o.net,m.kind==="tax"?m.tax:0);
      assert.equal(o.cost,m.cost+base);
      if(m.kind==="monopoly")assert.equal(m.demand-2*o.sold,marginalCost);
      else assert.equal(o.net,marginalCost);
      if(m.kind==="ceiling")assert.ok(o.shortage===2*base/3&&o.price===m.cap);
      else assert.equal(o.shortage,0);
    }
  }
});
test("some observations distinguish only a pair and others cannot identify a cause",()=>{
  const possibilities=(i:number,...items:Clue[])=>compare(i,new Set(items)).compatible;
  assert.equal(possibilities(0).length,5);
  assert.deepEqual(possibilities(0,"sold"),["cost","tax","conduct"]);
  assert.deepEqual(possibilities(0,"sold","net"),["tax"]);
  assert.deepEqual(possibilities(3,"sold"),["demand","ceiling"]);
  assert.deepEqual(possibilities(3,"sold","net","shortage"),["ceiling"]);
  assert.deepEqual(possibilities(2,"sold","net","shortage"),["cost","conduct"]);
  assert.deepEqual(possibilities(2,"sold","net","cost"),["conduct"]);
  assert.deepEqual(possibilities(4,"cost","net","sold"),["cost"]);
  const exercise=compare(4,new Set(["sold","net"]),9);
  assert.deepEqual(exercise.compatible,["cost","conduct"]);
  assert.equal(pair(exercise.actual,"cost"),"9 → 15");
  assert.equal(pair(exercise.actual,"net"),"9 → 12");
  assert.equal(pair(exercise.actual,"sold"),"9 → 6");
  assert.throws(()=>compare(-1,new Set()),LayoutGap);
});
test("each additional observation can only narrow the set, regardless of order",()=>{
  const fields=["sold","net","shortage","cost","conduct"] as const;
  assert.deepEqual(Object.keys(clues),fields);
  for(const [i,file] of files.entries()){
    for(let mask=0;mask<2**fields.length;mask++){
      const seen=fields.filter((_,j)=>mask&(1<<j));
      const options=compare(i,new Set(seen)).compatible;
      assert.ok(options.includes(file));
      assert.deepEqual(compare(i,new Set([...seen].reverse())).compatible,options);
      for(const field of fields)for(const id of compare(i,new Set([...seen,field])).compatible)
        assert.ok(options.includes(id));
    }
    assert.deepEqual(compare(i,new Set(fields)).compatible,[file]);
  }
});
