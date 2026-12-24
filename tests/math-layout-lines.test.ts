import { test } from "node:test";
import assert from "node:assert/strict";
import { aligned,linesTex } from "../src/experiments/math-layout/face/aligned.ts";
import { extent,ink } from "../src/experiments/math-layout/face/box.ts";
import { cells,calculation,foldPose,motion } from "../src/experiments/math-layout/course/line-model.ts";
import { LayoutGap } from "../src/experiments/math-layout/layout-values.ts";

const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-8);
test("a derivation centers relations and clears both tall neighbors",()=>{
  const lines=aligned([
    {id:"first",left:{root:{numerator:"a",denominator:"b"}},relation:"=",right:"c"},
    {id:"middle",relation:"≈",right:{root:"x",index:"3"}},
    {id:"last",left:"u+v",relation:"⇒",right:{matrix:[["x"],["y"],["z"]]}}
  ]);
  const groups=lines.lines.map(l=>lines.box.marks.filter(m=>m.id.startsWith("lines."+l.id+".")));
  for(const [i,group] of groups.entries()){
    const relation=group.find(m=>m.id.includes(".relation."))!;
    assert.ok(relation.kind==="glyph");
    close(relation.x+relation.glyph.width/2,lines.anchor);
    close(relation.y,lines.baselines[i]!);
    if(i)assert.ok(extent(group).top-extent(groups[i-1]!).bottom>=.5-1e-8);
    assert.ok(ink(relation).right<lines.box.width);
  }
  assert.ok(linesTex(lines.lines).includes("\\begin{aligned}"));
  assert.throws(()=>aligned([]),LayoutGap);
  assert.throws(()=>aligned([lines.lines[0]!,lines.lines[0]!]),LayoutGap);
});
test("both legal cuts retain every entry, all scalar subtotals and one origin per expression occurrence",()=>{
  for(const cell of cells)for(const split of [1,2] as const)for(const weight of [0,1] as const)
    for(const numeric of [false,true])for(const k of [0,1,2]){
      const p=calculation({cell,split,k,weight,numeric});
      assert.equal(p.result,p.subtotals[0]!+p.subtotals[1]!);
      // A symbolic zero and a negative number multiplied by zero denote
      // the same real scalar even when JS preserves a minus bit.
      assert.ok(p.term===p.left*p.right);
      assert.equal(p.chosen,cell.dot.pairs[k]);
      for(const f of [p.A,p.B]){
        const ids=f.blocks.flatMap(b=>b.ids);
        assert.equal(new Set(ids).size,f.side==="A"?6:9);
        assert.ok(f.blocks[p.group]!.ids.includes(f.side==="A"?p.chosen.left.id:p.chosen.right.id));
        for(const b of f.blocks)for(const progress of [0,.2,.5,.65,1]){
          const {content,label}=foldPose(b.bounds,b.title,progress);
          const name=extent(b.title.marks);
          const lower=b.bounds.bottom*content.scale+content.y;
          assert.ok(lower<=name.top*label.scale+label.y+1e-8);
          assert.ok(name.bottom*label.scale+label.y<=b.bounds.bottom+1e-8);
        }
      }
    }
});
test("the regrouping curve is a pure reading of the shared clock and restores both faces",()=>{
  assert.deepEqual(motion(0),motion(1));
  assert.deepEqual(motion(.5),{divide:1,fold:[1,1]});
  assert.deepEqual(motion(.75),{divide:1,fold:[1,0]});
  const observed=motion(.326);motion(.66);motion(.97);assert.deepEqual(motion(.326),observed);
  assert.throws(()=>motion(NaN),LayoutGap);
  assert.throws(()=>calculation({cell:cells[0]!,split:2,k:3,weight:0,numeric:false}),LayoutGap);
});
