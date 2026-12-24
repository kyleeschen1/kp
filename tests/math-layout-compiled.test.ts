import assert from "node:assert/strict";
import test from "node:test";
import { compileBook } from "../src/experiments/math-layout/course/compile-book.ts";
import { divisions,openPrepared,type PreparedBook } from "../src/experiments/math-layout/course/prepared-book.ts";
import { bookFrom } from "../src/experiments/math-layout/course/lesson-pages.ts";
import { suggested } from "../src/experiments/math-layout/course/lesson.ts";
import { LayoutGap } from "../src/experiments/math-layout/layout-values.ts";

test("every prepared step agrees at all 1001 positions, including repeated traces, links and signed zeros",()=>{
  for(const source of [suggested("drive","equation"),suggested("energy","energy"),suggested("modes","engineering"),
    {...suggested("drive","engineering"),at:711,release:{massKg:1.25,rateNPerM:7.5,startM:-.4,speedMPerS:.6}}]){
    const authored=bookFrom(source),prepared:PreparedBook=JSON.parse(JSON.stringify(compileBook(source)));
    const {book,first}=openPrepared(prepared);
    assert.equal(first,0);
    assert.equal(book.intro,authored.intro);
    assert.equal(book.title,authored.title);
    assert.equal(book.at,authored.at);
    assert.equal(book.pages.length,authored.pages.length);
    for(const [index,page] of book.pages.entries()){
      const {value,...rest}=page,{value:live,...expected}=authored.pages[index]!;
      assert.deepEqual(rest,expected);
      for(let k=0;k<=divisions;k++){
        const t=k*book.horizon/divisions;
        assert.equal(value(t),live(t));
      }
    }
  }
  const data=compileBook();
  assert.equal(data.pages.length,7);assert.equal(data.traces.length,4);
  const force=data.pages.find(p=>p.id==="force")!,rate=data.pages.find(p=>p.id==="rate")!;
  assert.equal(force.trace,rate.trace);
  assert.notEqual(force.label,rate.label);
  assert.deepEqual([force.unit,rate.unit],["N","m/s²"]);
  const plan=suggested("drive","equation");
  const other=compileBook({...plan,release:{...plan.release,massKg:2}});
  assert.equal(other.traces.length,5);
  assert.notEqual(other.pages.find(p=>p.id==="force")!.trace,other.pages.find(p=>p.id==="rate")!.trace);
  const selected=openPrepared(data,new URLSearchParams({at:"0",step:"drive"}));
  assert.equal(selected.first,6);assert.equal(selected.book.at,0);
});
test("damaged data, off-grid requests and malformed bookmarks have no substitute value",()=>{
  const book=compileBook();
  const reject=(change:Partial<PreparedBook>)=>assert.throws(()=>openPrepared({...book,...change}),LayoutGap);
  reject({traces:[]});
  reject({traces:["a"]});
  reject({traces:[".".repeat(book.traces[0]!.length)]});
  reject({traces:[btoa(String.fromCharCode(...new Uint8Array(8008).fill(255)))]});
  reject({pages:[book.pages[0]!,book.pages[0]!]});
  reject({at:Infinity});reject({horizon:0});
  for(const raw of ["at=3.5","at=-1","at=1001","at=3&at=3","step=new","step=rate&step=solution"])
    assert.throws(()=>openPrepared(book,new URLSearchParams(raw)),LayoutGap);
  const read=openPrepared(book).book.pages[0]!.value;
  for(const t of [NaN,.001,8.01,-.001,Infinity])assert.throws(()=>read(t),LayoutGap);
  assert.throws(()=>compileBook({...suggested(),steps:["solution"]}),LayoutGap);
});
