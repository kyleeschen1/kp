import test from "node:test";
import assert from "node:assert/strict";
import {inputs} from "../src/experiments/math-layout/passage/definition.ts";
import {scopeReading} from "../src/experiments/math-layout/passage/scope.ts";
import {pieceTracks} from "../src/experiments/math-layout/course/piece-tracks.ts";
import {plot} from "../src/experiments/math-layout/passage/value-graph.ts";
import {checkText,sheet,sideBySide,editionId} from "../src/experiments/math-layout/passage/sheet.ts";
import {functionCode} from "../src/experiments/math-layout/passage/listing.ts";

test("each fixed-axis curve and pin projects the actual rule, including negative and zero inputs",()=>{
  for(const x of inputs){
    const inner=x+1,answer=inner*inner+inner;
    const g=plot("g",x),f=plot("f",x);
    assert.deepEqual([g.input,g.output,f.input,f.output],[x,inner,inner,answer]);
    for(const p of [g,f]){
      assert.deepEqual(p.g,plot(p.rule,2).g);
      assert.ok(p.pin.x>=27&&p.pin.x<=279&&p.pin.y>=12&&p.pin.y<=158);
      assert.deepEqual(p.pin,p.point(p.input,p.output));
      assert.equal(p.base.x,p.pin.x);
      assert.equal(p.height.y,p.pin.y);
      const [a,b]=p.g.xDomain;
      for(let k=0;k<=100;k++){
        const t=k/100,u=a+(b-a)*t;
        const target=p.point(u,p.rule==="f"?u*u+u:u+1);
        for(const axis of ["x","y"] as const){
          const value=(1-t)**2*p.start[axis]+2*t*(1-t)*p.control[axis]+t*t*p.end[axis];
          assert.ok(Math.abs(value-target[axis])<.0003);
        }
      }
    }
  }
});

test("the worked value, two readings, listing and explanation retain one revision",()=>{
  for(const x of inputs){
    const v=x+1,n=v*v+v,scope=scopeReading(x),markup=sheet(x);
    assert.equal(scope.square,v*v);
    assert.equal(scope.result,n);
    assert.equal(scope.other,x*x+1);
    assert.equal(scope.other===scope.square,x===0);
    assert.equal(checkText(x).match(/<strong>(\d+)<\/strong>/g)?.join(""),`<strong>${n}</strong><strong>${x*x+x+1}</strong>`);
    assert.equal(markup.match(/<math /g)?.length,1);
    if(v<0)assert.match(markup,/<msup><mrow><mo>\(<\/mo><mo>−<\/mo><mn>\d<\/mn><mo>\)<\/mo><\/mrow>/);
    const plan=pieceTracks(scope.proof);
    for(const p of [0,.27,.68,1]){
      const first=plan.sample(p);
      plan.sample(1-p);
      assert.deepEqual(plan.sample(p),first);
      if(p===0||p===1)
        assert.deepEqual(first.filter(m=>m.opacity>0).map(m=>m.key).sort(),[...plan.states[p]!.marks.keys()].sort());
    }
    assert.equal(functionCode(x).source.sourceText,functionCode(2).source.sourceText);
    for(const paired of [false,true]){
      const html=sideBySide(x,paired);
      assert.equal(html.split(markup).length,paired?3:2);
      assert.equal(html.split(editionId(x)).length,paired?3:2);
    }
  }
});
