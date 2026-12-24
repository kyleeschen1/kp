import assert from "node:assert/strict";
import test from "node:test";
import {tex} from "../src/experiments/math-layout/cases.ts";
import {pieceTracks} from "../src/experiments/math-layout/course/piece-tracks.ts";
import {mathML} from "../src/experiments/math-layout/face/reading.ts";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {match,readings,q,difference} from "../src/experiments/math-layout/studies/rule-match.ts";
import {challenge,modes,check} from "../src/experiments/math-layout/studies/rule-cards.ts";

test("both directions compare the coefficient of a positive quadratic with a pinned calculation",()=>{
  for(const direction of readings){
    const exact=match(direction,2),extra=match(direction,3);
    assert.deepEqual(difference(exact,extra).added,difference(extra,exact).removed);
    assert.deepEqual(difference(exact,exact).keep,exact.steps);
    assert.deepEqual(difference(exact,exact).added,[]);
    assert.deepEqual(difference(extra,exact).removed,direction==="integral"?
      ["Split the integral","Complete the square","Integrate 1/q"]:["Differentiate R","Combine fractions"]);
    assert.doesNotMatch(tex(exact.output),/arctan|R/);
    assert.match(tex(direction==="integral"?extra.output:extra.input),/R/);
    for(const m of [extra,exact])for(let i=-40;i<=40;i++){
      const x=i/4,h=1e-5;
      const {primitive,r,a}=m.split;
      const rate=(2*x+m.b)/(x*x+2*x+5);
      assert.equal(q.q(x),x*x+2*x+5);
      assert.ok(q.q(x)>=4);
      assert.ok(Math.abs((primitive(x+h)-primitive(x-h))/(2*h)-rate)<1e-8);
      assert.equal((q.derivative(x)*a+r)/q.q(x),rate);
    }
  }
  assert.throws(()=>match("derivative",2.999999));
  assert.throws(()=>match("substitution",2));
});

test("four selected-row proofs seek into the very same mark sets at each settled state and in reverse",()=>{
  for(const direction of readings)for(const b of [2,3]){
    const {proof}=match(direction,b);
    const plan=pieceTracks(proof);
    for(const [index,state] of plan.states.entries()){
      const visible=plan.sample(index/proof.moves.length).filter(m=>m.opacity);
      assert.equal(visible.length,state.marks.size);
      for(const pose of visible){
        const mark=state.marks.get(pose.key)!.mark;
        assert.ok(Math.abs(mark.x-pose.x)<1e-10&&Math.abs(mark.y-pose.y)<1e-10);
        assert.equal(pose.opacity,1);
        assert.ok(Math.abs(pose.sy-mark.size)<1e-10);
      }
      assert.ok(state.box.marks.some(m=>m.symbol==="q"));
    }
    const visits=Array.from({length:1001},(_,i)=>plan.sample(i/1000));
    for(let i=1000;i>=0;i--){
      const result=plan.sample(i/1000);
      assert.deepEqual(result,visits[i]);
      const present=result.filter(m=>m.opacity>0);
      assert.ok(present.length);
      assert.equal(new Set(present.map(p=>p.key)).size,present.length);
      for(const p of present)assert.ok(p.sx>0&&p.sy>0&&p.opacity<=1);
    }
  }
});

test("each front is a separate projection with no hidden answer and feedback tracks the actual remainder",()=>{
  for(const direction of readings)for(const b of [2,3])for(const mode of modes){
    const card=challenge(match(direction,b),mode);
    const front=tex(card.formula);
    assert.ok(typeset(card.formula).marks.length);
    assert.ok(typeset(card.answer).marks.length);
    assert.ok(!front.includes("phantom")&&!mathML(card.formula).includes("mphantom"));
    assert.notEqual(front,tex(card.answer));
    if(mode==="cloze")assert.ok(front.endsWith("⋯"));
    if(mode==="transfer"){
      assert.deepEqual(card.values,[2,-3]);
      assert.equal(check(card,["2","−3"]).kind,"correct");
      assert.equal(check(card,["1","-3"]).kind,"retry");
      assert.equal(check(card,["2","3"]).kind,"retry");
      for(const x of [-8,-.5,0,2,17])assert.equal(card.values[0]!*q.derivative(x)+card.values[1]!,4*x+1);
    }else assert.deepEqual(card.values,[b-2]);
    assert.equal(check(card,card.values.map(String)).kind,"correct");
    assert.equal(check(card,card.values.map(v=>String(v-1))).kind,"retry");
    for(const text of ["","-","Infinity","3a","1/0","1e300","1.0.0"]){
      assert.equal(check(card,card.values.map(()=>text)).kind,"repair");
    }
    assert.throws(()=>check(card,[]));
  }
});
