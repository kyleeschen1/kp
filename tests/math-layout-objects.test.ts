import test from "node:test";
import assert from "node:assert/strict";
import {typeset} from "../src/experiments/math-layout/face/typeset.ts";
import {entries,changes,library,inventory,objectUrl} from "../src/experiments/math-layout/studies/inventory.ts";
import {contribution,directions,quadraticForm} from "../src/experiments/math-layout/studies/object-work.ts";
import {bins,signals} from "../src/experiments/math-layout/night/four-sample.ts";
import {inspect} from "../src/experiments/math-layout/latex/macros.ts";

test("all object roles are present in both real drawings with versioned links and checks",()=>{
  assert.equal(entries.length,25);
  for(const entry of entries){
    const record=library.packet(entry.id);
    assert.equal(record.entry,entry);
    const wire=JSON.parse(JSON.stringify(record));
    assert.equal(wire.entry.id,entry.id);
    assert.ok(record.check.prompt.endsWith("?")&&record.check.reason&&entry.assumption&&entry.limit);
    for(const [title,n] of entry.forms){
      const marks=typeset(n).marks;
      assert.ok(title&&marks.length);
      for(const role of entry.roles){
        const params=new URLSearchParams(objectUrl(entry.id,role.id));
        const {entry:e,selected}=library.select(params.get("id")!,params.get("role")!,params.get("rev")!);
        assert.equal(selected,role);
        assert.equal(entry,e);
        assert.ok(marks.some(m=>m.roles.includes(role.id)),entry.id+" "+role.id);
      }
      for(const m of marks)for(const name of m.roles)assert.ok(entry.roles.some(r=>r.id===name));
    }
    for(const edge of record.outgoing){
      assert.ok(library.packet(edge.to).incoming.includes(edge));
      assert.ok(record.dependencies.some(([id,revision])=>id===edge.to&&revision===library.get(edge.to).revision));
    }
  }
  assert.deepEqual(library.find("mixed partials").map(e=>e.id),["derivative.hessian"]);
  assert.deepEqual(library.find("clockwise bin").map(e=>e.id),["fourier.four"]);
  assert.equal(library.find("drag","model").length,2);
  assert.deepEqual(library.find("kinetic","model"),[]);
  assert.throws(()=>library.select("derivative.hessian","bin"),/role/);
  assert.throws(()=>library.select("fourier.four","turn","old"),/revision/);
  assert.throws(()=>inventory(entries.filter(x=>x.id!=="complex.turn")),/no definition/);
});

test("an alias preserves the quantity, a macro expands, a rewrite has a domain and drag changes the model",()=>{
  assert.equal(new Set(changes.map(r=>r.kind)).size,4);
  for(const change of changes){
    if(change.kind==="synonym"||change.kind==="macro"){
      const r=inspect(change.spelling,"open");
      assert.equal(r.kind,"inspected");
      if(change.kind==="synonym")assert.equal(r.links[0]!.object,change.from);
      else{
        assert.equal(r.direct?.id,change.from);
        const other=inspect(r.expanded,"open");
        assert.equal(other.kind,"inspected");
        assert.equal(other.direct?.id,r.direct.id);
      }
    }else if(change.kind==="model"){
      assert.notEqual(change.from,change.to);
      assert.throws(()=>inventory(entries,[{...change,to:change.from}]),/new model/);
      assert.ok(library.get(change.to).roles.some(r=>r.id==="drag"));
    }else{
      assert.throws(()=>inventory(entries,[{...change,requires:" "}]),/condition/);
      if(change.id==="divide"){
        for(const k of [2,4,13])for(const x of [-3,-1,1,2]){
          const U=k*x*x/2;assert.equal(2*U/(x*x),k);
        }
        assert.match(change.requires,/nonzero/);
      }
    }
  }
});

test("the four-sample role table agrees with an independent complex exponential at every bin",()=>{
  for(const source of signals)for(const k of bins){
    const {value,rows}=contribution(source.id,k);
    let re=0,im=0;
    for(const [n,x] of source.values.entries()){
      const angle=-2*Math.PI*n*k/4;
      re+=x*Math.cos(angle);im+=x*Math.sin(angle);
      assert.ok(Math.abs(value.steps[n]!.after.re-re)<1e-12);
      assert.ok(Math.abs(value.steps[n]!.after.im-im)<1e-12);
      assert.deepEqual(rows[n]!.slice(0,2),[String(n),String(x).replace("-","−")]);
    }
    assert.ok(Math.abs(value.magnitude-Math.hypot(re,im))<1e-12);
    if(!value.magnitude)assert.match(contribution(source.id,k).label,/undefined/);
  }
  for(const k of bins)assert.equal(contribution("A",k).value.magnitude,contribution("B",k).value.magnitude);
  assert.notDeepEqual(contribution("A",1).value.sum,contribution("B",1).value.sum);
  assert.throws(()=>contribution("A",4));assert.throws(()=>contribution("D",1));
});

test("the Hessian contribution equals the exact second difference in each chosen direction",()=>{
  for(const {a,b} of directions){
    const {pure,mixed,total,example,forms}=quadraticForm(a,b);
    const along=(s:number)=>example.evaluate({x:s*a,y:s*b});
    for(const t of [.125,.5,1])assert.equal(total,(along(t)+along(-t)-2*along(0))/(t*t));
    assert.equal(mixed,4*a*b);assert.equal(pure,2*a*a+4*b*b);
    for(const [,form] of forms)assert.ok(typeset(form).marks.some(m=>m.roles.includes("mixed")));
  }
  assert.throws(()=>quadraticForm(0,0));
});
