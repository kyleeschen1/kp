import {LatexParseError} from "../../../math/latex-parser.ts";
import type {LatexNotationToken} from "../../../math/latex-tokenizer.ts";
import type {Span,Written} from "./written.ts";
import {children} from "./projection.ts";

export type SpaceAt=Span & {join:number};

// A thin space belongs between whole operands, including their scripts.
// Resolve the two sides after recognizing derivatives and binding powers.
// Adding a mathematical operand here would change the product or the scope.
export function attachSpaces(root:Written,tokens:readonly LatexNotationToken[],
  spaces:readonly {index:number;offset:number}[]){
  const before=new Map<number,Written>(),after=new Map<number,Written>();
  function visit(w:Written){
    switch(w.kind){
      case "pair":
        if(w.op!=="adjacent")after.set(w.left.end,w);
        before.set(w.right.start,w);
        break;
      case "call":before.set(w.argument.start,w);break;
      case "integral":
        if(!w.implicitOne)before.set(w.body.start,w);
        before.set(w.differential.start,w);
        before.set(w.variable.start,w);
        break;
      case "derivative":
        for(const [i,direction] of w.directions.entries()){
          if(i)before.set(direction.marker.start,w);
          before.set(direction.variable.start,w);
        }
        before.set(w.body.start,w);
        break;
      case "limit":
        before.set(w.arrow.start,w);
        before.set(w.target.start,w);
        before.set(w.body.start,w);
        break;
      case "sum":
        after.set(w.binder.end,w);
        before.set(w.lower.start,w);
        before.set(w.body.start,w);
        break;
      case "negate":before.set(w.body.start,w);break;
    }
    children(w).forEach(visit);
  }
  visit(root);
  for(const {index,offset} of spaces){
    const prev=tokens[index-1],next=tokens[index]!;
    const left=prev?prev.offset+prev.value.length+Number(prev.kind==="command"):-1;
    const join=before.has(next.offset)?next.offset:left;
    const owner=before.get(next.offset)??after.get(left);
    if(!owner)throw new LatexParseError("Place a thin space between operands or beside a printed operator.",
      offset,"an inline space between complete parts");
    (owner.spaces??=[]).push({start:offset,end:offset+2,join});
  }
}

export function explicitSpaces(w:Written):SpaceAt[]{
  return [...w.spaces??[],...children(w).flatMap(explicitSpaces)].sort((a,b)=>a.start-b.start);
}
