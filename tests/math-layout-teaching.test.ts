import test from "node:test";
import {strict as assert} from "node:assert";
import {assumptions,brief,checkResponse,encode,goals,preset,propose,recommend,request,resume,shorter,tasks,validate,
  type Brief} from "../src/experiments/math-layout/studies/lesson-request.ts";
import {localBook,lessonLink,problem} from "../src/experiments/math-layout/studies/lesson-reading.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";
import {standard} from "../src/experiments/math-layout/course/orbit.ts";
import {library} from "../src/experiments/math-layout/studies/inventory.ts";

test("optional vector and derivative readings are independent of one another and of the assessed goal",()=>{
  for(const goal of goals)for(const vectors of [true,false])for(const calculus of [true,false]){
    const b=brief({goal,knows:assumptions.filter(k=>k==="vectors"?vectors:k==="calculus"?calculus:true),
      include:["contrast",...(vectors?["component"]:[]),...(calculus?["rate"]:[])]});
    const full=recommend(b),core=shorter(b);
    assert.equal(full.named.some(i=>i.step==="component"),vectors);
    assert.equal(full.named.some(i=>i.step==="rate"),calculus);
    assert.equal(full.named.filter(i=>i.use==="adapt").length,1+Number(vectors));
    assert.deepEqual(core.named.map(r=>r.step),goal==="observe"?["observe"]:["observe",goal]);
    assert.deepEqual(full.lesson.release,standard);
    const pages=localBook(full).pages, last=pages.at(-1)!;
    assert.deepEqual(pages.map(p=>p.id),full.named.map(i=>i.step));
    assert.equal(last.id,"contrast");
    assert.equal(last.text,library.select(full.named.at(-1)!.object).entry.limit);
    const vector=pages.find(p=>p.id==="component");
    if(vector)for(const t of [0,1,2,5])assert.ok(Math.abs(vector.value(t)+.6*Math.sin(2*t))<1e-12);
    const expected={force:"−1.2 N",energy:"0.6 m/s",observe:"Left"};
    assert.equal(problem(full).item.correct[0],expected[goal]);
    assert.equal(full.proposal.assessment,tasks[goal].assess);
    for(const variant of [0,1,2,3,4]){
      const task=problem(full,variant);
      assert.deepEqual(task,problem(core,variant));
      if(variant)assert.notDeepEqual(task.release,standard);
      assert.equal(new Set([task.item.correct,...task.item.alternatives].map(o=>o[0])).size,3);
    }
    for(const k of b.knows.filter(k=>k==="vectors"||k==="calculus")){
      assert.throws(()=>recommend({...b,knows:b.knows.filter(a=>a!==k)}),/assumes/);
    }
  }
});

test("teacher and model both use the supplied object revisions and dependency graph, even in a different order",()=>{
  const b=preset("engineering"), packet=request(b), p=propose(b);
  assert.deepEqual(packet.options.map(row=>row.binding),p.steps);
  for(const {binding:v} of packet.options){
    const obj=packet.inventory.find(row=>row.id===v.object)!;
    assert.equal(obj.revision,v.revision);
    assert.ok(obj.roles.some(role=>role.id===v.role));
    for(const dep of library.dependencies(v.object))assert.ok(packet.inventory.some(row=>row.id===dep.id));
  }
  const [observe,component,force,rate]=p.steps;
  const route=validate(b,JSON.stringify({...p,steps:[observe,force,component,rate]}));
  assert.deepEqual(route.named.map(v=>v.step),["observe","force","component","rate"]);
  assert.deepEqual(resume(decodeURIComponent(encode(route))),route);
  assert.match(lessonLink(route,"force",640),/step=force&at=640#/);
  assert.throws(()=>lessonLink(route,"energy",1),LayoutGap);
  assert.throws(()=>lessonLink(route,"rate",1001),LayoutGap);
  assert.throws(()=>resume(decodeURIComponent(encode(route)).replace("spring.1","other")),LayoutGap);
  assert.throws(()=>resume(decodeURIComponent(encode(route)).replace('"knows":','"knows":[],"knows":')),LayoutGap);
});

test("unsupported proposals locate the first missing skill, impossible claim or invalid binding",()=>{
  const b=preset("engineering"),p=propose(b);
  const [observe,component,force,rate]=p.steps;
  function reject(input:Brief,proposal:unknown,at:string,reason?:RegExp){
    const result=checkResponse(input,typeof proposal==="string"?proposal:JSON.stringify(proposal));
    assert.equal(result.kind,"unsupported");
    assert.equal(result.path,at);
    if(reason)assert.match(result.reason,reason);
  }
  reject(preset("observe","force"),propose(preset("observe","force")),"steps[1]",/algebra/);
  reject({...b,knows:["signs","algebra","calculus"]},p,"steps[1]",/vectors/);
  reject({...b,knows:["signs","algebra","vectors"]},p,"steps[3]",/derivatives/);
  reject(b,{...p,goal:"energy"},"goal");
  reject(b,{...p,assessment:"calculus"},"assessment",/signed-force/);
  reject(b,{...p,steps:[observe,rate,force,component]},"steps[1]",/before/);
  reject(b,{...p,steps:[observe,observe,force,rate]},"steps[1]",/one copy/);
  reject(b,{...p,steps:[observe,force,rate]},"steps");
  for(const field of ["role","revision","object","step"]){
    reject(b,{...p,steps:[{...observe,[field]:"unsupported"},component,force,rate]},"steps[0]."+field);
  }
  reject(b,{...p,script:"script"},"lesson.script");
  reject(b,JSON.stringify(p).replace('"step":','"step":"bad","step":'),"source");
  reject(b,JSON.stringify(p).replace('"version":1','"version":1e999'),"version");
  reject(b,"[","source");
  reject(b," ".repeat(4100),"source");
  assert.throws(()=>brief({...b,knows:["algebra","algebra"]}),LayoutGap);
  assert.throws(()=>brief({...b,include:["loss"]}),LayoutGap);
});
