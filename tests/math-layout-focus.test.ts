import test from "node:test";
import assert from "node:assert/strict";
import {attention,links,plot,read,sample,scene,snap,views} from "../src/experiments/math-layout/focus/model.ts";
import {geometry} from "../src/experiments/math-layout/focus/drawing.ts";
import {focusPage} from "../src/experiments/math-layout/focus/page.ts";
import {validateKpCrossViewCorrespondenceMap} from "../src/tutorial/cross-view-correspondence.ts";

test("the two readings coincide exactly twice on the slider and stay on the same vertical",()=>{
  const equal:number[]=[];
  const frames=[plot(294,306),plot(466,445),plot(960,480)];
  for(let i=-20;i<=30;i++){
    const x=i/10;
    const r=sample(x);
    assert.equal(r.height,i*i/200);
    assert.equal(r.slope,x);
    if(r.height===r.slope)equal.push(x);
    for(const frame of frames){
      const {p,q}=geometry(frame,r);
      assert.equal(p.x,q.x);
      assert.equal(p.y===q.y,r.height===r.slope);
      assert.ok(Math.abs((q.y-p.y)/frame.pitch-(r.height-r.slope))<.00004);
      for(const mark of [p,q]){
        assert.ok(mark.x>9&&mark.x<frame.width-9);
        assert.ok(mark.y>9&&mark.y<frame.height-9);
      }
    }
  }
  assert.deepEqual(equal,[0,2]);
  for(const bad of [NaN,-3,3.01,Infinity])assert.throws(()=>sample(bad));
  for(const bad of [NaN,-1,0,Infinity])assert.throws(()=>plot(bad,300));
  assert.equal(snap(-5),-2);
  assert.equal(snap(7),3);
});
test("a preview does not modify the selected input, layout or addressable view",()=>{
  const from=(tail:string)=>read(new URL("https://example.org/focus.html"+tail));
  assert.deepEqual(from("?x=invalid#absent"),{x:2,view:"graph",beside:false});
  const choice=from("?x=2.57&beside=1#table");
  assert.deepEqual(choice,{x:2.6,view:"table",beside:true});
  const current=scene(choice);
  for(const v of views){
    const preview=scene(choice,v);
    assert.equal(preview.view,v);
    assert.deepEqual(preview.values,current.values);
    assert.deepEqual(scene(choice),current);
  }
  assert.equal(scene(from("?x=3#equation")).retreat,true);
  assert.equal(scene(from("?x=3&beside=1#equation")).retreat,false);
  assert.equal(scene(from("?x=3&beside=1")).view,"derivative");
});
test("every projected quantity has its own ink, including the accessible fraction",()=>{
  const {article}=focusPage();
  assert.deepEqual(validateKpCrossViewCorrespondenceMap(links),[]);
  assert.equal(attention.transmissions.length,6);
  for(const member of links.members)assert.ok(article.includes('data-entity="'+member.id+'"'));
  assert.match(article,/<mfrac>/);
  assert.match(article,/<rect x="[^"]+" y="[^"]+" width="[\d.]+" height="[\d.]+"\/>/);
});
