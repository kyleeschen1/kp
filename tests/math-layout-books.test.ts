import test from "node:test";
import {strict as assert} from "node:assert";
import {compare,contrast,errors,offDiagonal,opening,readings,returnTo,visit} from "../src/experiments/math-layout/night/cross-book.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout.ts";

test("both ordered cross products survive equal values, and matching totals need not imply symmetry",()=>{
  assert.deepEqual(errors.pieces.map(p=>p.value),[16,6,6,81]);
  assert.deepEqual(contrast.pieces.map(p=>p.value),[16,18,-6,81]);
  assert.ok(errors.symmetric&&!contrast.symmetric);
  for(const model of [errors,contrast]){
    assert.equal(model.total,109);
    assert.equal(model.pieces.reduce((a,b)=>a+b.value,0),model.total);
    assert.deepEqual(model.pieces.map(p=>p.source),model.matrix.rows.flat().map(e=>e.id));
    assert.equal(new Set(model.pieces.map(p=>p.source)).size,4);
  }
  assert.equal(2*contrast.pieces[1]!.value,36);
});
test("a cross-book visit restores its original edition, contribution, notation and local step",()=>{
  assert.deepEqual(readings.algebra.order,[...readings.statistics.order].reverse());
  for(const book of ["algebra","statistics"] as const)for(const section of readings[book].order)for(const entry of offDiagonal){
    const v=visit(book,section,entry),link=compare(v);
    assert.deepEqual(returnTo(link),v);
    assert.notEqual(link.to.book,v.book);
    assert.equal(link.to.source,v.source);
    assert.equal(link.to.section,section==="twice"?"entry":"twice");
    assert.deepEqual(opening(new URLSearchParams({book,cell:entry,passage:section,rev:v.revision})),v);
    assert.throws(()=>returnTo({...link,from:{...v,revision:contrast.id}}),LayoutGap);
    assert.throws(()=>returnTo({...link,to:{...link.to,edition:v.edition}}),LayoutGap);
    assert.throws(()=>returnTo({...link,to:visit(link.to.book,link.to.section,entry==="12"?"21":"12")}),LayoutGap);
    assert.throws(()=>compare({...v,source:contrast.pieces[1]!.source}),LayoutGap);
  }
  assert.throws(()=>opening(new URLSearchParams("rev=v0")),LayoutGap);
  assert.throws(()=>opening(new URLSearchParams("edition=retired")),LayoutGap);
  assert.throws(()=>opening(new URLSearchParams("cell=11")),LayoutGap);
});
