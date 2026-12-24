import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {pieceTracks} from "../src/experiments/math-layout/course/piece-tracks.ts";
import {monomial} from "../src/experiments/math-layout/course/power-grid.ts";
import {fingerprint} from "../src/experiments/math-layout/studies/power-parts.ts";
import {powerPool,frameBatch,localTime,type Request,type Board} from "../src/experiments/math-layout/studies/power-pool.ts";

const normal:Request={font:"equation",gap:0,variable:"x",revision:1,size:16};

function equalGeometry(a:Board,b:Board,allTimes:boolean){
  assert.equal(a.cells.length,b.cells.length);
  const positions=allTimes?Array.from({length:1001},(_,k)=>k/1000):[0,.175,.432,.5,.76,.873,1];
  for(const [i,cell] of a.cells.entries()){
    const candidate=b.cells[i]!;
    const {motion:left,...bounds}=cell.geometry,{motion:right,...other}=candidate.geometry;
    assert.deepEqual(bounds,other);
    assert.deepEqual(cell.drawings,candidate.drawings);
    assert.deepEqual([...cell.marks],[...candidate.marks]);
    for(const t of positions){
      const aa=left.sample(t),bb=right.sample(t);
      if(aa.length!==bb.length)assert.fail("Changed the mark count in cell "+i);
      for(const [j,m] of aa.entries()){
        const n=bb[j]!;
        if(n.key!==m.key||n.part!==m.part||n.x!==m.x||n.y!==m.y||
          n.sx!==m.sx||n.sy!==m.sy||n.opacity!==m.opacity)
          assert.fail(`Changed mark ${m.key} in cell ${i} at ${t}`);
      }
    }
  }
}

test("every one of 256 cells agrees with the original sampler at 1,001 positions",()=>{
  const pool=powerPool(),independent=pool.acquire(normal,"direct"),shared=pool.acquire(normal,"shared");
  const a=independent.read(),b=shared.read();
  assert.deepEqual(b.counts,{marks:2528,outlines:23,parts:80,layouts:35,motions:6});
  assert.equal(new Set(b.cells.map(c=>c.geometry)).size,35);
  assert.equal(new Set(b.cells.map(c=>c.geometry.motion)).size,6);
  const access=b.cells.map((cell,index)=>({cell,index}));
  const expected=[[1,1,1],[3,3,16],[6,48,256]];
  for(const [k,n] of [1,16,256].entries()){
    for(const [j,mode] of (["together","row","each"] as const).entries()){
      let visited=0;
      const samples=frameBatch(access.slice(0,n),.5,16,mode,({index},poses,time)=>{
        assert.ok(index===visited++);
        assert.equal(time,localTime(.5,index,16,mode));
        assert.deepEqual(poses,a.cells[index]!.geometry.motion.sample(time));
      });
      assert.equal(samples,expected[k]![j]);
      assert.equal(visited,n);
    }
  }
  equalGeometry(a,b,true);
  for(const entry of b.cells){
    const {m,n}=entry.spot;
    const proof=pieceTracks(monomial({m,n}));
    assert.deepEqual(proof.sample(.415),entry.geometry.motion.sample(.415));
  }
});

test("scoped sharing survives genuine font, spacing and variable changes and preserves source data",()=>{
  const file=readFileSync("src/assets/fonts/kp-new-computer-modern-mono-regular.woff");
  assert.equal(createHash("sha256").update(file).digest("hex"),fingerprint.mono);
  const pool=powerPool();
  for(const variable of ["x","y"] as const)for(const font of ["equation","mono"] as const)for(const gap of [0,1/6,.5]){
    const spec={...normal,font,gap,variable,revision:variable==="x"?1:2};
    const shared=pool.acquire(spec,"shared").read();
    const original=pool.acquire(spec,"direct").read();
    equalGeometry(original,shared,false);
    if(font==="mono"&&!gap&&variable==="x")assert.equal(shared.counts.layouts,37);
    const first=shared.cells[0]!;
    const base=[...first.marks.values()].find(m=>m.part==="base")!.mark;
    assert.equal(base.symbol,variable);
    assert.ok(base.kind==="glyph"&&base.glyph.id.startsWith("mono.")===(font==="mono"));
    assert.ok(first.proof.steps[0]!.explain.includes("respect to "+variable));
    assert.equal(pool.size()<=2,true);
  }
});

test("warm entries cannot cross revisions, nearby widths, stale bindings or reader lifetimes",()=>{
  const pool=powerPool();
  const req={...normal,gap:.25,size:4};
  const a=pool.acquire(req,"shared"),b=pool.acquire(req,"shared");
  assert.ok(!a.warm&&b.warm);
  assert.equal(a.read(),b.read());
  const pose=b.read().cells[0]!.geometry.motion.sample(.623);
  a.release();a.release();
  assert.throws(()=>a.read(),/released/);
  const c=pool.acquire({...req,gap:req.gap+Number.EPSILON},"shared");
  assert.ok(!c.warm&&c.read()!==b.read());
  assert.notEqual(c.read().cells[0]!.geometry.motion,b.read().cells[0]!.geometry.motion);
  const d=pool.acquire({...req,font:"mono"},"shared");
  assert.equal(pool.size(),2);
  assert.ok(!d.warm&&!pool.acquire(req,"shared").warm);
  assert.throws(()=>pool.acquire({...req,variable:"y"},"shared"),/conflicting/);
  const next=pool.acquire({...req,variable:"y",revision:2},"shared");
  assert.equal(pool.size(),1);
  assert.notEqual(next.read(),b.read());
  assert.throws(()=>pool.acquire(req,"direct"),/stale/);
  pool.clear();
  assert.throws(()=>pool.acquire(req,"shared"),/stale/);
  assert.deepEqual(b.read().cells[0]!.geometry.motion.sample(.623),pose);
  for(const gap of [NaN,Infinity,-0,-.001,1.001]){
    assert.throws(()=>pool.acquire({...req,revision:3,gap},"shared"),/gap/);
  }
  assert.throws(()=>localTime(NaN,0,16,"row"),/time/);
});
