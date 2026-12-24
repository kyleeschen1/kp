import { constant } from "../../../math/expression.ts";
import {tex} from "../cases.ts";
import { createKpScalarExpression,createKpScalarParameter,createKpTypedMatrixFromRows } from "../../../math/typed-semantic-math.ts";
import type { Notation } from "../cases.ts";
import { quantities,energyTerms,storedEnergy,type Energy } from "../course/energy.ts";
import { dictionary,relations } from "../course/spring-math.ts";
import { description } from "./calculus.ts";
import type { Formula,Declaration } from "./meaning.ts";
import { dimensions,readNotation,walk,type Meaning } from "./notation.ts";
import { addressOf,children,projectMath,sourceText } from "./projection.ts";
import {explicitSpaces} from "./spaces.ts";
import type { Span,Written } from "./written.ts";

export const examples=[
  ["energy","A spring term",String.raw`\elastic{k}{x}`],
  ["alias","Same role, new spelling",String.raw`\elastic{k}{s}`],
  ["space","One space, same term",String.raw`\frac{k\,x^2}{2}`],
  ["pairs","Three explicit spaces",String.raw`P\,T+V\,V+V\,b`],
  ["named","One named quantity","U"],
  ["sum","Motion and stretch",String.raw`\kinetic{m}{v}+\elastic{k}{x}`],
  ["work","Accumulating energy",String.raw`\int_0^x k x\,dx`],
  ["rate","A partial derivative",String.raw`\frac{\partial U}{\partial x}`],
  ["approach","Approach from the right",String.raw`\lim_{t\to 0^+}\frac{\sin t}{t}`],
  ["open","What does f do?","f(x)^2"],
  ["shapes","A square product",String.raw`\det(A^T A)`]
] as const;
const A=createKpTypedMatrixFromRows({id:"example.A",rows:[[1,0,2],[0,1,1]].map((r,i)=>
  r.map((c,j)=>createKpScalarExpression({id:"example.A."+i+j,expression:constant(c)})))});
export type Convention="open"|"factor"|"sin";
export function vocabulary(mode:Convention){
  const names=new Map<string,Declaration>();
  for(const q of ["k","x","m","v"] as const)
    names.set(q,{value:quantities[q],role:dictionary[q][1]+" in "+dictionary[q][2]});
  names.set("s",{value:quantities.x,role:"Displacement in m, written s"});
  names.set("U",{value:storedEnergy.elastic,role:energyTerms.elastic.label});
  names.set("K",{value:storedEnergy.kinetic,role:energyTerms.kinetic.label});
  names.set("A",{value:A,role:"Linear map with 2 rows and 3 columns"});
  if(mode==="factor")names.set("f",{value:createKpScalarParameter({id:"example.factor",name:"f"}),role:"Scalar multiplier"});
  if(mode==="sin")names.set("f",{value:{kind:"unary",name:"sin"},role:"Sine function"});
  return names;
}

function directTerm(name:Energy):Notation{
  const {id,factor,squared}=energyTerms[name];
  const quantity=(q:typeof factor|typeof squared)=>({part:q.id,notation:q.name});
  return {part:id,notation:{numerator:{row:[quantity(factor),{base:quantity(squared),sup:"2"}]},denominator:"2"}};
}
function compare(f:Formula) {
  if(f.value.kind!=="scalar-expression")return;
  const expression=JSON.stringify(f.value.expression);
  for(const name of ["elastic","kinetic"] as const)if(expression===JSON.stringify(storedEnergy[name].expression)){
    return {id:storedEnergy[name].id,notation:directTerm(name),label:energyTerms[name].label};
  }
  if(expression===JSON.stringify(relations.energy.right))
    return {id:"spring.energy",notation:{row:[directTerm("kinetic"),"+",directTerm("elastic")]},label:"Total mechanical energy"};
  return undefined;
}

export type Link = {at:Span;label:string;detail:string;object:string};
function links(formula:Formula,tree:Meaning){
  const items:Link[]=[];
  const meanings=walk(tree);
  const roles=new Map(meanings.map(m=>[m.at,m]));
  const transpose=new Set(meanings.flatMap(m=>m.op==="transpose"&&"sup" in m.at?[m.at.sup]:[]));
  for(const op of formula.operations)
    items.push({at:op.operator,label:op.kind,object:addressOf(op.operator),detail:description(op)});
  const macros=(w:Written)=>{
    if(w.kind==="macro"){
      const term=energyTerms[w.name];
      items.push({at:w.command,label:term.label,object:term.id,detail:term.condition+
        " The command supplies the square and the division by two."});
    }
    children(w).forEach(macros);
  };
  macros(formula.written);
  for(const s of formula.symbols){
    const at=s.written,role=roles.get(at);
    const origin=s.binder??at;
    const meaning=s.declaration?.role??(transpose.has(at)?"Transpose the matrix":
      s.role==="binding"?"Declares a local variable":
      s.role==="bound"?"Bound to the variable at character "+(origin.start+1):
      s.coordinate?"Coordinate of "+s.coordinate:"Free name");
    const v=s.declaration?.value;
    const object=transpose.has(at)?"transpose":role?.object??(v?.kind==="unary"?v.name:v?.id)??"free."+at.name;
    items.push({at,label:at.name,detail:meaning,object});
  }
  return items.sort((a,b)=>a.at.start-b.at.start);
}

// Expanded writing is another editable source. Reconstructing it from
// flattened ink would discard braces in e.g. \sin{x+y} and {x+y}^2.
function expand(formula:Formula){
  const replacements:{at:Span;text:string}[]=[];
  function visit(node:Written){
    if(node.kind==="macro")replacements.push({at:node,text:tex(projectMath(node,false))});
    else children(node).forEach(visit);
  }
  visit(formula.written);
  return replacements.sort((a,b)=>b.at.start-a.at.start).reduce((s,{at,text})=>
    s.slice(0,at.start)+text+s.slice(at.end),formula.source);
}
export function inspect(source:string,mode:Convention){
  const result=readNotation(source,vocabulary(mode));
  if(result.kind==="repair"){
    const start=result.offset;
    const token=/^\\(?:[a-zA-Z]+|.)/.exec(source.slice(start))?.[0];
    const end=Math.min(source.length,start+(token?.length??1));
    return {kind:"repair",start,end,message:result.message} as const;
  }
  const r=result.resolution;
  if(r.kind==="conflict")return {kind:"repair",start:r.at.start,end:r.at.end,message:r.message} as const;
  const tree=r.tree;
  const explain=(m:Meaning)=>sourceText(source,m.at)+" · "+m.op+" · "+dimensions(m.shape);
  const notes=r.kind==="ambiguous"?r.readings.map(pair=>{
    const head=pair.head.name;
    const power=pair.application.op==="power";
    return "At character "+(pair.head.start+1)+", "+(power?
      "raise the result of "+head+" to the power, or multiply "+head+" by the powered argument.":
      "apply "+head+" to the argument or multiply "+head+" by it.");
  }):[...result.operations.map(description),...walk(tree).flatMap(m=>m.condition?[m.condition]:[])];
  const direct=r.kind==="resolved"?compare(result):undefined;
  for(const term of Object.values(energyTerms)){
    if(direct&&(direct.id===term.id||direct.id==="spring.energy")&&!notes.includes(term.condition))
      notes.push(term.condition);
  }
  const spaces=explicitSpaces(result.written);
  if(spaces.length)notes.push((spaces.length===1?"A written thin space starts":"Written thin spaces start")+
    " at "+(spaces.length===1?"character ":"characters ")+spaces.map(s=>String(s.start+1)).join(", ")+
    ". Each adds one sixth of an em to the printed row. The operands keep their meanings.");
  return {kind:"inspected",formula:result,expanded:expand(result),ambiguous:r.kind==="ambiguous",notes,spaces,
    label:r.kind==="ambiguous"?"Two readings remain for each open call":explain(tree),
    parts:walk(tree).map(explain),direct,
    links:links(result,tree),notation:projectMath(result.written)} as const;
}
