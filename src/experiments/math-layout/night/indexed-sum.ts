import { createKpFiniteBinderSemanticId as id, defineKpFiniteBinderSource,
  KP_FINITE_BINDER_VOCABULARY_AUTHORITY, type KpFiniteBinderSource }
  from "../../../domain-ir/finite-binder-vocabulary.ts";
import { proveKpFiniteBinderScope } from "../../../semantic/finite-binder-scope-proof.ts";
import { defineKpFiniteBinderRange } from "../../../semantic/finite-binder-range.ts";
import { LayoutGap } from "../layout.ts";
import { impact, product } from "./matrix-example.ts";
import type { Notation } from "../cases.ts";

export const roles=["counter","column","component"] as const;
export type Role=typeof roles[number];
export type Letter="j"|"k";
const declaration=id("row.index");
export const uses={counter:declaration,column:id("row.matrix-index"),component:id("row.vector-index")};
export const row=id("row.free-i");
export const fixedRow={
  output:"row.output",matrix:"row.matrix",result:"row.output.2",
  at:(column:number)=>"row.matrix.2."+column
};
const term = product.cell(1,1);
const {value} = impact(0,0);

export function requestName(current:Letter, desired:Letter|"i", only?:Role){
  const name=(role:Role)=>!only||role===only?desired:current;
  const draft:KpFiniteBinderSource={
    schemaVersion:"kp.finite-binder-source.v1",kind:"finite-binder-source",
    authority:KP_FINITE_BINDER_VOCABULARY_AUTHORITY,id:id("row.product"),
    operator:{role:"operator",operator:"sum",id:id("row.operator")},
    binder:{role:"binder-declaration",symbol:name("counter"),id:declaration},
    lowerBound:{role:"lower-bound",value:1,id:id("row.lower")},
    upperBound:{role:"upper-bound",value:term.dot.pairs.length,id:id("row.upper")},
    body:{id:id("row.template"),role:"body-template",freeSymbols:["a","i","x"],
      sourceLatex:"a_{i"+name("column")+"}x_{"+name("component")+"}",
      references:(["column","component"] as const).map(role=>({
        id:uses[role],role:"bound-reference",symbol:name(role),bindsTo:declaration
      }))}
  };
  const scope=proveKpFiniteBinderScope(draft,[{id:row,symbol:"i"}]);
  if (scope.status!=="verified") return {kind:"gap",code:scope.diagnostic.code,
    message:"Changing one occurrence breaks the link. Rename the counter and both uses together."} as const;
  if (scope.proof.shadowedEnclosingDeclarationIds.includes(row) || desired==="i")
    return {kind:"gap",code:"capture",message:"The row index i is fixed here. Renaming the counter to i would capture that free index."} as const;
  const source=defineKpFiniteBinderSource(draft);
  const proof=defineKpFiniteBinderRange(source,scope.proof);
  if(proof.status!=="verified") throw new LayoutGap(source.id,proof.diagnostic.message);
  // KP's generic expansion kernel has a one-reference body. Here both
  // references address the same column of a specific typed dot product.
  const terms=proof.range.values.map(index=>{
    const pair=term.dot.pairs[index-1]!;
    if (pair.index!==index-1 || pair.left!==term.row.entries[index-1] || pair.right!==term.column.entries[index-1])
      throw new LayoutGap(source.body.id,"The pair does not use the same bound index.");
    const refs=source.body.references.map(ref=>({id:ref.id+"."+index,from:ref.id,owner:ref.bindsTo,index}));
    return {index,pair,refs,a:value(pair.left),x:value(pair.right),amount:value(pair.product)};
  });
  return {kind:"verified",letter:desired,source,scope:scope.proof,terms,
    output:value(term.result),column:product.columns[1]!.map(c=>value(c.result))} as const;
}
export function initialSum(){
  const base=requestName("j","j");
  if(base.kind!=="verified") throw new LayoutGap("sum",base.message);
  return base;
}
export type IndexedSum=ReturnType<typeof initialSum>;

export function notation(model:IndexedSum,visibleTimes:boolean){
  const index=(role:Role)=>({occurrence:uses[role],glyph:model.letter});
  const times=visibleTimes?[{glyph:"⋅",occurrence:"pair.times"}]:[];
  const sum:Notation={row:[
    {base:"y",sub:{glyph:"i",occurrence:fixedRow.output}},"=",{sumFrom:{row:[index("counter"),"=1"]},to:"n"},
    {base:"a",sub:{row:[{glyph:"i",occurrence:fixedRow.matrix},index("column")]}},...times,{base:"x",sub:index("component")}
  ]};
  const expansion:Notation={row:[{base:"y",sub:{glyph:"2",occurrence:fixedRow.result}},"=", ...model.terms.flatMap(({index,refs})=>[
    ...(index===1?[]:["+"]), {base:"a",sub:{row:[{glyph:"2",occurrence:fixedRow.at(index)},{glyph:String(index),occurrence:refs[0]!.id}]}},
    ...(visibleTimes?[{glyph:"⋅",occurrence:"times."+index}]:[]),
    {base:"x",sub:{glyph:String(index),occurrence:refs[1]!.id}}
  ])]};
  return {sum,expansion};
}
