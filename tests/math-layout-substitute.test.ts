import test from "node:test";
import assert from "node:assert/strict";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";
import { part,row } from "../src/experiments/math-layout/course/proof-tracks.ts";
import { captureExample,orders } from "../src/experiments/math-layout/course/composition.ts";
import { readFormula } from "../src/experiments/math-layout/latex/meaning.ts";
import { destinations } from "../src/experiments/math-layout/latex/replacement.ts";
import { pieceTracks } from "../src/experiments/math-layout/course/piece-tracks.ts";

test("grouping a role across a plus or equality never changes row spacing",()=>{
  const reference=typeset("(t+u)=a-b");
  const owned=typeset(row(part("before","("),part("free","t"),part("after","+u)"),
    part("rhs",row("=a",part("subtract","-b")))));
  assert.equal(owned.width,reference.width);
  assert.deepEqual(owned.marks.map(m=>m.x),reference.marks.map(m=>m.x));
  assert.deepEqual(owned.marks.at(-1)?.roles,["subtract","rhs"]);
  assert.equal(owned.marks.filter(m=>m.roles.includes("after")).length,3);
});

test("each free use receives one shared argument, with different positions in each order",()=>{
  assert.deepEqual(orders.fg.sites.map(x=>x.at.start),[0,4]);
  assert.equal(orders.fg.sites[0]?.source,orders.fg.sites[1]?.source);
  assert.equal(orders.gf.sites.length,1);
  for(const c of Object.values(orders)){
    const p=pieceTracks(c.proof);
    for(const [x,i] of Array.from({length:101},(_,i)=>[i/10-5,i] as const)){
      assert.equal(c.at(x).result,c.at(x).outer);
      const pose=p.sample(i/100);
      assert.ok(pose.every(m=>Number.isFinite(m.x+m.y+m.sx+m.sy+m.opacity)));
      if(i%50===0)assert.equal(pose.filter(m=>m.opacity>0).length,p.states[i/50]!.marks.size);
    }
    for(const site of c.sites){
      assert.equal(p.states[1]!.groups.get(site.call)!.length,4);
      assert.ok(p.states[2]!.groups.has(site.body));
    }
  }
  assert.equal(orders.fg.at(2).result,12);
  assert.equal(orders.gf.at(2).result,7);
  assert.equal(orders.fg.at(-.5).result,orders.gf.at(-.5).result);
});

test("capture checks apply at the destination and never turn a bound occurrence into an input",()=>{
  function formula(s:string){
    const f=readFormula(s);assert.equal(f.kind,"read",s);return f;
  }
  const check=(outer:string,argument="t")=>destinations(formula(outer),"x",formula(argument));
  const capture=captureExample(false);assert.equal(capture.kind,"capture");
  assert.equal(capture.plan.conflicts[0]?.binder.name,"t");
  assert.equal(check(String.raw`\int_0^x(t+1)\,dt`).kind,"ready");
  assert.equal(check(String.raw`\int_0^1 x\,dx`).kind,"absent");
  assert.equal(check(String.raw`\sum_{t=0}^n(x+t)`).kind,"capture");
  assert.equal(check(String.raw`\lim_{t\to 0}(x+t)`).kind,"capture");
  assert.equal(check(String.raw`\int_0^1 x\,dt`,String.raw`\int_0^1 t\,dt`).kind,"ready");
  assert.equal(check(String.raw`\frac{d}{dx}x^2`).kind,"coordinate");
  const nested=check(String.raw`\int_0^1\int_0^1(x+u)\,du\,dt+x`,"t+u");
  assert.equal(nested.kind,"capture");
  assert.deepEqual(nested.conflicts.map(p=>p.binder.name),["t","u"]);
  assert.equal(nested.sites.length,2);
  const safe=captureExample(true);assert.equal(safe.kind,"ready");
  assert.equal(safe.at(2),2.5);
  assert.equal(pieceTracks(safe.proof).states.length,3);
});
