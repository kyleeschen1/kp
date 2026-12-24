import test from "node:test";
import assert from "node:assert/strict";
import { typeset } from "../src/experiments/math-layout/face/typeset.ts";
import { catalog,type Entry } from "../src/experiments/math-layout/course/catalog.ts";
import { mechanics } from "../src/experiments/math-layout/course/mechanics-catalog.ts";
import { methodsCatalog } from "../src/experiments/math-layout/course/methods-catalog.ts";

const records:readonly Entry[]=[...mechanics,...methodsCatalog];
const lib=catalog(records);
test("each catalog role is addressable in both forms and a selection never depends on glyph spelling",()=>{
  assert.equal(records.length,17);
  const same={part:"factor",notation:"x"};
  assert.throws(()=>typeset({row:[same,same]}),/distinct identity/);
  const repeated=typeset({row:[same,{...same,instance:"second"}]}).marks;
  assert.deepEqual(repeated[0]?.roles,repeated[1]?.roles);
  assert.notEqual(repeated[0]?.occurrence,repeated[1]?.occurrence);
  for(const record of records){
    const roles=new Set(record.roles.map(r=>r.id));
    for(const [,form] of record.forms){
      const marks=typeset(form).marks;
      assert.deepEqual(new Set(marks.flatMap(m=>m.roles)),roles,record.id);
    }
    assert.deepEqual(JSON.parse(JSON.stringify(lib.packet(record.id))).entry,record);
    for(const edge of lib.forward(record.id)){
      assert.ok(lib.uses(edge.to).includes(edge));
      if(edge.kind==="component")
        assert.equal(record.roles.find(r=>r.id===edge.role)!.component,edge.to);
    }
  }
});
test("a particular teaching route distinguishes components and prerequisites and orders transitive dependencies",()=>{
  const deps=lib.dependencies("spring.energy").map(r=>r.id);
  assert.equal(deps.length,6);
  assert.ok(deps.indexOf("spring.x")<deps.indexOf("spring.elastic"));
  assert.equal(lib.forward("spring.equation").find(e=>e.kind==="requires")?.to,"calculus.derivative");
  assert.equal(lib.find("linear Hessian")[0]?.id,"derivative.hessian");
  assert.equal(lib.find("stiffness").some(r=>r.id==="spring.k"),true);
  const sample=lib.get("spring.x");
  assert.throws(()=>catalog([sample,sample]),/unique/);
  assert.throws(()=>catalog([{...sample,requires:[["spring.x","cycle"]]}]),/cycle/);
  assert.throws(()=>catalog([{...sample,roles:[{...sample.roles[0]!,component:"other"}]}]),/definition/);
  assert.throws(()=>catalog([{...sample,roles:[...sample.roles,...sample.roles]}]),/distinct/);
  assert.throws(()=>catalog([{...sample,readings:[["external","https://example.com"]]}]),/local/);
  assert.throws(()=>lib.get("not-here"),/definition/);
});
