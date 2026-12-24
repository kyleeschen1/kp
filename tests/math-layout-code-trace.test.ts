import test from "node:test";
import assert from "node:assert/strict";
import {bill,heapListing} from "../src/experiments/math-layout/studies/code-model.ts";
import {inputs} from "../src/experiments/math-layout/passage/definition.ts";
import {selectable,functionCode,program,type Program} from "../src/experiments/math-layout/passage/listing.ts";
import {trace} from "../src/experiments/math-layout/night/heap-trace.ts";

function check(p:Program){
  const markup=selectable(p);
  assert.equal(markup.replace(/<[^>]*>/g,"").replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&amp;","&"),p.source.sourceText);
  assert.equal(new Set(p.source.tokens.map(t=>t.id)).size,p.source.tokens.length);
  for(const t of p.source.tokens)assert.equal(p.source.sourceText.slice(t.startOffset,t.endOffset),t.text);
}
test("each selectable program is the complete source, independent of the chosen trace state",()=>{
  for(const x of inputs){
    const lesson=functionCode(x);
    check(lesson);
    assert.equal(lesson.statements[3]!.value,"return "+(x+1)*(x+2));
    assert.deepEqual(lesson.statements.map(s=>s.link),["definitions","replace","square","check"]);
  }
  const heap=heapListing();
  check(heap);
  assert.deepEqual(heap.statements.map(s=>s.id),[...trace.map(t=>t.event),"result"]);
  assert.equal(heap.statements.at(-1)!.value,"return 9");
  assert.equal(heap.statements[5]!.value,"8 5 3 2 | 9");
  assert.throws(()=>program("gap",[heap.statements[0]!,heap.statements[0]!]));
  assert.throws(()=>program("gap",[{...heap.statements[0]!,occurrences:["p"]}]));
});
test("a single product changes parent with stable bindings under wrap and indentation",()=>{
  const ids=bill(48,2,8).listing.source.tokens.map(t=>t.id);
  for(const n of [22,24,32,48])for(const space of [2,4] as const)for(const price of [8,12]){
    const {listing,edit}=bill(n,space,price);
    check(listing);
    assert.equal(listing.statements.at(-1)!.value,"return "+(price*3+5));
    assert.deepEqual(listing.source.tokens.map(t=>t.id),ids);
    assert.deepEqual(edit.tracks.filter(t=>t.carried).map(t=>t.token.id),["price","times","quantity"]);
    const find=(id:string)=>listing.source.tokens.find(t=>t.id===id)!.statement;
    assert.equal(find("price"),"product");
    assert.equal(find("plus"),"total");
    assert.equal(find(edit.binding.declaration),"product");
    assert.equal(find(edit.binding.reference),"total");
  }
});
