import {test} from "node:test";
import {strict as assert} from "node:assert";
import {compileKpTypeScriptFrontend} from "../scripts/typescript-refactor-frontend.ts";
import {verifyScope,evaluate,extraction,revision} from "../src/experiments/math-layout/night/extraction.ts";
import {LayoutGap} from "../src/experiments/math-layout/layout-values.ts";

test("bounded extraction preserves operands, addition and end punctuation in both source projections",()=>{
  const {before,after}=extraction(50,2);
  assert.equal(before.sourceText,"const total = price * quantity + shipping;");
  assert.equal(after.sourceText,"const subtotal = price * quantity;\nconst total = subtotal + shipping;");
  for(const width of [22,23,24,26,33,34,35,40,42,43,60])for(const indent of [2,4] as const){
    const plan=extraction(width,indent);
    for(const source of [plan.before,plan.after]){
      const rows=source.sourceText.split("\n");
      for(const line of rows)assert.ok(line.length<=width);
      for(const t of source.tokens){
        assert.equal(rows[t.y]!.slice(t.x,t.x+t.text.length),t.text);
        assert.equal(source.sourceText.slice(t.startOffset,t.endOffset),t.text);
      }
    }
    for(const [p,source] of [[0,plan.before],[1,plan.after]] as const){
      const poses=plan.sample(p).filter(t=>t.reveal===1);
      assert.equal(poses.length,source.tokens.length);
      for(const {id,x,y} of poses){
        const t=source.tokens.find(other=>other.id===id)!;
        assert.equal(t.x,x);assert.equal(t.y,y);
      }
    }
    for(const f of [0,.21,.5,.66,.85,1]){
      const positions=plan.sample(f);
      const first=positions.find(t=>t.id==="price")!,last=positions.find(t=>t.id==="quantity")!;
      assert.equal(first.y,last.y);
      assert.ok(Math.abs(last.x-first.x-8)<1e-9);
      const plus=positions.find(t=>t.id==="plus")!,end=positions.find(t=>t.id==="total.stop")!;
      assert.equal(plus.y,end.y);
      assert.ok(Math.abs(end.x-plus.x-10)<1e-9);
    }
    for(let i=0;i<=120;i++){
      const positions=plan.sample(i/120);
      for(const [j,a] of positions.entries()){
        if(!a.reveal)continue;
        for(const [k,b] of positions.entries()){
          if(k<=j||!b.reveal||Math.abs(a.y-b.y)>.76)continue;
          const aEnd=a.x+plan.tracks[j]!.token.text.length*a.reveal;
          const bEnd=b.x+plan.tracks[k]!.token.text.length*b.reveal;
          assert.ok(aEnd<=b.x+1e-8||bEnd<=a.x+1e-8,
            width+" columns at "+i+" / 120, "+a.id+" crossed "+b.id);
        }
      }
    }
  }
  assert.throws(()=>revision(false,12,2),LayoutGap);
  assert.throws(()=>verifyScope(["subtotal"],true),LayoutGap);
  assert.throws(()=>verifyScope([],false),LayoutGap);
  assert.throws(()=>evaluate(1,Infinity,0),LayoutGap);
  for(const p of [-2,0,8,12])assert.equal(evaluate(p,3,5).total,p*3+5);
});

test("KP frontend confirms a declaration and one reference in a single direct-number scope",()=>{
  const plan=extraction(24,4);
  for(const source of [plan.before,plan.after]){
    const start="function totalCost(price:number, quantity:number, shipping:number) {\n";
    const result=compileKpTypeScriptFrontend({path:"extraction.ts",revisionId:source.id,
      sourceText:start+source.sourceText+"\nreturn total;\n}"});
    assert.equal(result.status,"accepted",JSON.stringify(result.diagnostics));
    const product=result.syntax.find(n=>n.kindName==="BinaryExpression"&&n.text==="price * quantity")!;
    assert.deepEqual(product.facts?.referencedNames,["price","quantity"]);
    assert.equal(product.startOffset,start.length+source.tokens.find(t=>t.id==="price")!.startOffset);
    const names=result.syntax.filter(n=>n.kindName==="Identifier"&&n.text==="subtotal");
    if(source===plan.before){assert.equal(names.length,0);continue;}
    assert.equal(names.length,2);
    for(const [i,id] of [plan.binding.declaration,plan.binding.reference].entries()){
      const occurrence=source.tokens.find(t=>t.id===id)!;
      assert.equal(names[i]!.startOffset,start.length+occurrence.startOffset);
      assert.equal(result.syntax.find(n=>n.id===names[i]!.parentId)?.kindName,i===0?"VariableDeclaration":"BinaryExpression");
    }
  }
});
