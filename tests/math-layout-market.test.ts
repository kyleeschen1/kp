import test from "node:test";
import assert from "node:assert/strict";
import { market, conditions, games, walkthrough, reading } from "../src/experiments/math-layout/night/market-model.ts";

test("each one-parameter comparison resets the other parameter and stops at the variety boundary",()=>{
  const results=(settings:ReturnType<typeof conditions>)=>games.map(game=>market(game,settings));
  const base=results(conditions("cost",0));
  assert.deepEqual(base,results(conditions("demand",0)));
  assert.deepEqual(base.map(v=>v.kind==="computed"?[v.Q,v.P,v.surplus,v.profit,v.loss]:null),[
    [12,2,72,0,0],[6,8,18,36,18],[8,6,32,32,8],[12,2,72,0,0],null]);
  assert.equal(reading(base[2]!,"entry"),"(9, 5)");
  assert.equal(reading(base[1]!,"entry"),"Choose a game");
  const qp=(s:"cost"|"demand")=>results(conditions(s,1)).map(v=>v.kind==="computed"?[v.Q,v.P]:null);
  assert.deepEqual(qp("cost"),[[9,5],[4.5,9.5],[6,8],[9,5],null]);
  assert.deepEqual(qp("demand"),[[15,2],[7.5,9.5],[10,7],[15,2],null]);
  assert.throws(()=>market("competition",{A:2,m:2}));
  assert.throws(()=>conditions("cost",NaN));
});

test("each displayed solution satisfies its own decision rule and surplus accounting",()=>{
  for(const shock of ["cost","demand"] as const)for(let i=0;i<=30;i++){
    const {A,m}=conditions(shock,i/30);
    for(const game of games){
      const o=market(game,{A,m});
      if(o.kind==="conditional"){
        assert.equal(game,"variety");
        assert.ok(!("P" in o));
        continue;
      }
      assert.ok(Math.abs(o.P+o.Q-A)<1e-10);
      assert.ok(Math.abs(o.surplus+o.profit+o.loss-(A-m)**2/2)<1e-10);
      if(game==="monopoly")assert.ok(Math.abs(A-2*o.Q-m)<1e-10);
      else if(game==="cournot")assert.ok(Math.abs(o.firmQ!-(A-m-o.firmQ!)/2)<1e-10);
      else assert.ok(Math.abs(o.P-m)<1e-10);
    }
  }
});

test("a selected set of rows gives five ordered readings with comparable and conditional quantities",()=>{
  const walk=walkthrough(["P","profit"],conditions("cost",1));
  assert.deepEqual(walk.map(s=>s.game),games);
  assert.deepEqual(walk.map(s=>s.values.map(v=>v.id)),games.map(()=>["P","profit"]));
  assert.deepEqual(walk[1]!.values.map(v=>v.value),["9.5","20.25"]);
  assert.match(walk[4]!.values[0]!.value,/Requires/);
  assert.throws(()=>walkthrough([],conditions("cost",0)));
  assert.throws(()=>walkthrough(["P","P"],conditions("cost",0)));
});
