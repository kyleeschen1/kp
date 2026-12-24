import {strict as assert} from "node:assert";
import test from "node:test";
import {connect,label,names,network,source} from "../src/experiments/math-layout/night/network-model.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout.ts";

const distance=(a:{x:number;y:number},b:{x:number;y:number})=>Math.hypot(a.x-b.x,a.y-b.y);
test("exposed arrows start and end on the indicated disks and clear their neighbors",()=>{
  for(let tick=0;tick<=1000;tick++)for(const tight of [false,true]){
    const {at,edges,flight}=network(tick/1000,tight);
    for(const {from,to,geometry:g,weight,id} of edges){
      if(!weight){assert.equal(g,undefined);continue;}
      if(tight&&id==="BE"){assert.equal(g?.kind,"gap");continue;}
      assert.ok(g?.kind==="arrow",id);
      const a=at(from),b=at(to);
      assert.ok(Math.abs(distance(g.tail,a)-a.r)<1e-10);
      assert.ok(Math.abs(distance(g.tip,b)-b.r)<1e-10);
      assert.ok(Math.abs(distance(g.tail,g.tip)-g.exposed)<1e-10);
      assert.ok(g.exposed>5*2.9*weight);
      for(const key of names){
        if(key===from||key===to||key==="G"&&!flight)continue;
        const c=at(key);
        const dx:number=g.tip.x-g.tail.x,dy:number=g.tip.y-g.tail.y;
        const t=Math.min(1,Math.max(0,((c.x-g.tail.x)*dx+(c.y-g.tail.y)*dy)/(dx*dx+dy*dy)));
        assert.ok(distance({x:g.tail.x+t*dx,y:g.tail.y+t*dy},c)>c.r+5,id+" crosses "+key+" at "+tick);
      }
    }
  }
});
test("coincidence is a located routing gap before division, never an invented arrow",()=>{
  const a={x:0,y:0,r:32};
  for(const x of [0,1e-12,63,64,79.999]){
    assert.equal(connect(a,{...a,x}).kind,"gap");
  }
  assert.equal(connect(a,{...a,x:80}).kind,"arrow");
  assert.throws(()=>connect(a,{...a,r:-1}),LayoutGap);
  assert.throws(()=>connect(a,{...a,y:NaN}),LayoutGap);
  assert.throws(()=>network(2),LayoutGap);
});
test("a new node label has independent identities linked to each original occurrence",()=>{
  const occurrences=source.marks.map(m=>m.occurrence);
  assert.deepEqual(occurrences,["rule.base","rule.power"]);
  assert.deepEqual(label.marks.map(m=>m.occurrence),occurrences);
  assert.equal(new Set([...source.marks,...label.marks].map(m=>m.id)).size,4);
  const routes=(p:number)=>network(p).edges.filter(e=>e.geometry).map(e=>e.id);
  assert.deepEqual(routes(0),routes(.25));
  assert.deepEqual(routes(1),["AB","BC","CD","DA","BE","CG","GF"]);
  assert.ok(routes(.75).includes("CF"));
});
