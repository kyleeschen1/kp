import type { Notation } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { part } from "./catalog.ts";
import type { ReferenceRow,Cell } from "./reference.ts";

// Replace the semantic subtree before any accessible or visible projection.
// A phantom would put the solution in MathML, copy text and layout metrics.
export function blank(value:Notation,role:string){
  let found=0;
  function visit(n:Notation):Notation{
    if(typeof n==="string"||"space" in n||"glyph" in n||"fn" in n||"upright" in n)return n;
    if("part" in n){
      const notation=visit(n.notation);
      if(n.part!==role)return {...n,notation};
      found++;
      return part("blank","⋯");
    }
    if("row" in n)return {row:n.row.map(visit)};
    if("matrix" in n)return {matrix:n.matrix.map(row=>row.map(visit))};
    if("numerator" in n)return {numerator:visit(n.numerator),denominator:visit(n.denominator)};
    if("sumFrom" in n)return {sumFrom:visit(n.sumFrom),to:visit(n.to)};
    if("base" in n)return {base:visit(n.base),...n.sup===undefined?{}:{sup:visit(n.sup)},...n.sub===undefined?{}:{sub:visit(n.sub)}};
    if("parentheses" in n)return {parentheses:visit(n.parentheses)};
    if("fenced" in n)return {...n,fenced:visit(n.fenced)};
    if("root" in n)return {root:visit(n.root),...n.index===undefined?{}:{index:visit(n.index)}};
    if("namedOperator" in n)return {...n,lower:visit(n.lower)};
    if("operator" in n)return {...n,...n.lower===undefined?{}:{lower:visit(n.lower)},...n.upper===undefined?{}:{upper:visit(n.upper)}};
    if("phantom" in n)throw new LayoutGap(role,"Use a visible role with no phantom content.");
    const exhaustive:never=n;
    return exhaustive;
  }
  const result=visit(value);
  if(found!==1)throw new LayoutGap(role,"Name exactly one occurrence to recall.");
  return result;
}

export function recall(row:ReferenceRow){
  const {column,role,prompt}=row.recall;
  const answer=row.cells[column];
  if(!answer)throw new LayoutGap(row.id,"Choose a populated cell.");
  let front:Cell="⋯";
  if(role){
    if(typeof answer==="string")throw new LayoutGap(row.id,"Choose a role in a formula.");
    front={math:blank(answer.math,role)};
  }
  return {prompt,front,answer,role,column};
}
