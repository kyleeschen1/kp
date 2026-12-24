import test from "node:test";
import assert from "node:assert/strict";
import {workingPlan} from "../src/experiments/math-layout/passage/working.ts";
import {explain} from "../src/experiments/math-layout/passage/explanation.ts";
import {syntaxModel,pickHere} from "../src/experiments/math-layout/passage/syntax.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

const model=syntaxModel(workingPlan());
test("glyph, operation, source and occurrence remain distinct through a substitution",()=>{
  for(const sheet of ["f","g",0,1,2] as const){
    const scene=model.read({sheet});
    assert.ok(scene.choices.some(c=>c.kind==="operation"));
    for(const c of scene.choices){
      const located=model.locate(model.save({sheet},c));
      assert.equal(located.choice.key,c.key);
      const reading=explain(c,2);
      for(const text of Object.values(reading))assert.ok(text.length);
      if(c.kind==="operation")assert.ok(c.targets.length>=2);
    }
  }
  const calls=model.read({sheet:1}).letters.filter(c=>c.symbol==="x");
  const expanded=model.read({sheet:2}).letters.filter(c=>c.symbol==="x");
  assert.equal(new Set([...calls,...expanded].map(model.origin)).size,1);
  assert.equal(new Set([...calls,...expanded].map(c=>c.key)).size,4);
  assert.match(explain(calls[0]!,2).binding,/under the square/);
  assert.match(explain(calls[1]!,2).binding,/after the plus/);
  const right=model.save({sheet:"work",p:.34},calls[1]!);
  assert.throws(()=>model.locate({...right,surface:{sheet:"work",p:.05}}),/absent/);
  assert.throws(()=>model.locate({...right,revision:"new"}),e=>e instanceof LayoutGap&&e.path==="revision");
  assert.throws(()=>model.locate({...right,source:"same spelling"}),/absent/);
  assert.throws(()=>model.locate({...right,surface:{sheet:"work",p:NaN}}));
  for(let n=0;n<=250;n++){
    const scene=model.read({sheet:"work",p:n/250});
    assert.ok(scene.entries.every(e=>e.alpha>0&&e.mark.size>0));
    for(const c of scene.choices){
      assert.ok(c.targets.every(t=>scene.letters.some(l=>l.key===t)));
      assert.ok(explain(c,2).meaning);
    }
  }
});
test("continuous rail keeps each shrinking function with its own argument until the call clears",()=>{
  for(const p of [.5,.555,.589,.61,.76,.88,1]){
    const surface={sheet:"work",p,continuous:true} as const;
    const scene=model.read(surface);
    const calls=scene.letters.filter(c=>c.symbol==="g");
    const apply=scene.operations.filter(c=>c.part==="apply");
    assert.equal(calls.length,apply.length);
    for(const c of apply){
      assert.equal(c.targets.length,4);
      assert.ok(c.targets.every(key=>scene.letters.find(l=>l.key===key)?.site===c.site));
      assert.equal(model.locate(model.save(surface,c)).choice.key,c.key);
    }
    const inputs=scene.letters.filter(c=>c.symbol==="x");
    assert.deepEqual(inputs.map(c=>c.site),[0,1]);
    assert.equal(model.origin(inputs[0]!),model.origin(inputs[1]!));
  }
});
test("a point between letters asks for a choice and a call gap identifies application",()=>{
  const scene=model.read({sheet:2});
  const [x,plus]=scene.letters.slice(1,3);
  const hit=pickHere(scene,(x!.box.right+plus!.box.left)/2,-.24);
  assert.equal(hit.kind,"ambiguous");
  assert.equal(hit.choices.length,2);
  assert.equal(pickHere(scene,-8,0).kind,"miss");
  const call=model.read({sheet:0}),app=call.operations.find(c=>c.symbol==="g")!;
  const gap=pickHere(call,(app.box.left+app.box.right)/2,-.21);
  assert.equal(gap.kind,"hit");assert.equal(gap.choice.key,app.key);
  assert.match(explain(app,2).meaning,/application/);
  assert.throws(()=>pickHere(scene,NaN,0),LayoutGap);
});
