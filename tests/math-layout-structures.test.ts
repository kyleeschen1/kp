import assert from "node:assert/strict";
import test from "node:test";
import {structureMotion} from "../src/experiments/math-layout/studies/structure-motion.ts";
import {examples,exchanged,isStructure} from "../src/experiments/math-layout/studies/structure-examples.ts";
import {ink} from "../src/experiments/math-layout/face/box.ts";
import {face} from "../src/experiments/math-layout/face/math-face.ts";
import {prepareShaft} from "../src/experiments/math-layout/studies/assembled.ts";
import {compileProof} from "../src/experiments/math-layout/course/proof-motion.ts";
import {integralSteps,smallFrames} from "../src/experiments/math-layout/course/integral-steps.ts";

test("assembled caps have continuous ink through changes of count and exact positions at rest",()=>{
  for(const id of ["matrix","radical"] as const){
    const plan=structureMotion(id);
    assert.equal(plan.shafts.length,id==="matrix"?2:3);
    for(const shaft of plan.shafts){
      const counts=new Set<number>();
      for(let i=0;i<=1000;i++){
        const t=i/1000;
        const {members,overlaps}=shaft.frame(t);
        counts.add(members.length);
        for(const [j,overlap] of overlaps.entries()){
          assert.ok(overlap>=face.minOverlap-1e-9);
          assert.ok(Math.abs(ink(members[j+1]!).bottom-ink(members[j]!).top-overlap)<1e-8);
        }
        const last=members.at(-1)!;
        if(last.kind==="rule"){
          const cap=ink(members.at(-2)!);
          assert.ok(cap.right>last.x&&Math.abs(ink(last).top-cap.top)<1e-8);
        }
        if(i===0||i===1000){
          const native=(i===0?plan.a:plan.b).marks.filter(m=>m.assembly===shaft.id);
          assert.equal(members.length,native.length);
          for(const [k,m] of members.entries()){
            const before=native[k]!;
            assert.ok(Math.abs(m.x-before.x)+Math.abs(m.y-before.y)<1e-8);
          }
        }
      }
      assert.ok(counts.size>=2);
      assert.throws(()=>shaft.frame(-.1));
    }
    assert.throws(()=>prepareShaft("broken",plan.a.marks,plan.b.marks),/assembled/);
    if(id==="radical")for(const [i,b] of [plan.a,plan.b].entries()){
      const diagonal=Array.from({length:i+3},(_,j)=>Number(b.marks.filter(m=>
        m.roles.includes((j===3?"entry.":"diag.")+j+j)).map(m=>m.symbol).join("")));
      assert.equal(Math.sqrt(diagonal.reduce((a,x)=>a*x,1)),i?24:6);
    }
  }
});
test("scope studies retain origins, keep limits outside sigma and fix the equals sign",()=>{
  assert.ok(Math.abs(exchanged(false)-29/12)<1e-10&&Math.abs(exchanged(true)-47/18)<1e-10);
  for(const name of Object.keys(examples)){
    assert.ok(isStructure(name));
    const plan=structureMotion(name);
    const mid=plan.sample(.47);
    let fixed:number|undefined;
    for(let i=0;i<=200;i++){
      const {poses,offset}=plan.sample(i/200);
      const marks=poses.flatMap((p,j)=>p.opacity?[{...plan.tracks[j]!.to,...p}]:[]);
      const role=(id:string)=>marks.filter(m=>m.roles.includes(id));
      if(i===0||i===200){
        const expected=(i?plan.b:plan.a).marks.filter(m=>!m.assembly);
        assert.equal(marks.length,expected.length);
        for(const m of marks){
          const n=expected.find(n=>n.occurrence===m.occurrence)!;
          assert.ok(Math.abs(m.x-n.x)+Math.abs(m.y-n.y)<1e-8);
        }
      }
      if(name==="balance"){
        const x=role("equals")[0]!.x+offset;
        fixed??=x;
        assert.ok(Math.abs(x-fixed)<1e-10);
        assert.equal(role("entry.left").length,role("entry.right").length);
      }
      if(name==="limits"){
        const s=ink(role("sigma")[0]!);
        for(const m of [...role("upper"),...role("lower")]){
          const b=ink(m);
          assert.ok(b.left>s.right||b.top>s.bottom||b.bottom<s.top);
        }
      }
      if(name==="fraction"){
        assert.equal(role("half").length,3);
        const bar=role("half").find(m=>m.kind==="rule")!;
        const top=role("half").find(m=>m.symbol==="1")!;
        assert.ok(Math.abs((top.y-bar.y)-(plan.a.marks.find(m=>m.symbol==="1")!.y+.25))<1e-8);
        if(i>=52&&i<=148)assert.ok(role("half").every(m=>ink(m).bottom< -plan.a.rise));
      }
    }
    assert.deepEqual(plan.sample(.47),mid);
    assert.throws(()=>plan.sample(NaN));
  }
});
test("legible integral framing preserves native scale, survivors and a distinct control",()=>{
  const plan=compileProof(integralSteps);
  for(let i=0;i<=1000;i++){
    const marks=plan.sample(i/1000).filter(m=>m.opacity>0);
    for(const m of marks)assert.equal(m.sy,plan.material.get(m.key)!.mark.size);
    if(i>=800){
      const shift=marks.filter(m=>m.part==="shift");
      assert.equal(shift.length,3);
      assert.equal(new Set(shift.map(m=>m.y)).size,1);
      assert.equal(shift.every(m=>m.opacity===1),true);
      assert.ok(!marks.some(m=>m.part==="second.int")||!marks.some(m=>m.part==="inverse"));
    }
  }
  const old=compileProof(smallFrames);
  assert.ok(old.sample(.315).some(m=>m.part==="second.int"&&m.sy<.4));
  assert.throws(()=>compileProof({...integralSteps,moves:integralSteps.moves.map((m,i)=>
    i?m:{...m,readable:{kind:"receive-copy",during:"Can this be a copy?"}})}),/frame/);
});
