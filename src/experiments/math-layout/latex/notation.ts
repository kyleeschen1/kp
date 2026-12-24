import { energyTerms } from "../course/energy.ts";
import { readFormula, type Declaration, type Formula, type Vocabulary } from "./meaning.ts";
import { addressOf, children } from "./projection.ts";
import type { Name, Span, Written } from "./written.ts";

export type Shape = { kind:"scalar" } | { kind:"matrix"; rows:number; columns:number };
const scalar:Shape = {kind:"scalar"};
const matrix = (rows:number,columns:number):Shape => ({kind:"matrix",rows,columns});
export const dimensions=(s:Shape)=>s.kind==="scalar"?"scalar":s.rows+" × "+s.columns;

type Op = "macro"|"reference"|"literal"|"group"|"negative"|"sum"|"difference"|"product"|"scale"|"matrix product"|
  "quotient"|"root"|"power"|"matrix"|"transpose"|"inverse"|"determinant"|"application"|"equation"|
  "summation"|"derivative"|"integral"|"limit"|"choice"|"index";
export type Meaning = {
  op:Op; at:Span; shape:Shape; parts:readonly Meaning[];
  object?:string; condition?:string;
};
export type Reading = {head:Name; product:Meaning; application:Meaning};
export type Resolution =
  | {kind:"resolved"; tree:Meaning}
  | {kind:"ambiguous"; tree:Meaning; readings:readonly Reading[]}
  | {kind:"conflict"; at:Span; message:string};

export function walk(tree:Meaning):Meaning[] {
  const seen=new Set<Meaning>();
  function collect(item:Meaning) {
    if(seen.has(item))return;
    seen.add(item);
    for(const child of item.parts)collect(child);
  }
  collect(tree);
  return [...seen];
}

class Conflict extends Error {
  readonly at:Span;
  constructor(at:Span,message:string){super(message);this.at=at;}
}
function reject(at:Span,message:string):never { throw new Conflict(at,message); }
function requireScalar(m:Meaning,role:string){
  if(m.shape.kind!=="scalar")reject(m.at,role+" must be a scalar. Found "+dimensions(m.shape)+".");
}
function square(m:Meaning,operation:string){
  if(m.shape.kind!=="matrix"||m.shape.rows!==m.shape.columns)
    reject(m.at,operation+" needs a square matrix. Found "+dimensions(m.shape)+".");
}
const node=(op:Op,at:Span,shape:Shape,parts:Meaning[]=[],condition?:string):Meaning=>
  ({op,at,shape,parts,...(condition?{condition}:{})});

function product(at:Span,left:Meaning,right:Meaning){
  const a=left.shape,b=right.shape;
  if(a.kind==="scalar"||b.kind==="scalar")
    return node(a.kind===b.kind?"product":"scale",at,a.kind==="scalar"?b:a,[left,right]);
  if(a.columns!==b.rows)reject(right.at,
    `The left matrix has ${a.columns} columns. The right one has ${b.rows} rows. These must agree.`);
  return node("matrix product",at,matrix(a.rows,b.columns),[left,right]);
}
function fraction(w:Span,a:Meaning,b:Meaning){
  requireScalar(b,"The divisor");
  return node("quotient",w,a.shape,[a,b],"The divisor must be nonzero.");
}

function power(at:Span,base:Meaning,sup:Written,visit:(w:Written)=>Meaning){
  const shape=base.shape;
  if(shape.kind==="matrix"){
    if(sup.kind==="name"&&sup.name==="T")return node("transpose",at,matrix(shape.columns,shape.rows),[base]);
    const inverse=sup.kind==="negate"&&sup.body.kind==="number"&&sup.body.literal==="1";
    if(!inverse&&!(sup.kind==="number"&&/^\d+$/.test(sup.literal)))
      reject(sup,"Use T for transpose, −1 for inverse or a nonnegative integer power.");
    square(base,inverse?"An inverse":"A matrix power");
    if(inverse)return node("inverse",at,shape,[base],"The matrix must be invertible.");
  }
  const exponent=visit(sup);
  requireScalar(exponent,"The exponent");
  return node("power",at,shape,[base,exponent]);
}

function reference(name:Name,def:Declaration|undefined,id:string){
  const value=def?.value;
  if(value?.kind==="unary"||value?.kind==="typed-function")
    reject(name,"Supply a parenthesized argument for "+name.name+".");
  const shape=value?.kind==="typed-matrix"?matrix(value.rowCount,value.columnCount):scalar;
  return {...node("reference",name,shape),object:value?.id??id};
}

// The two branches share the argument. Keep choices local and linked by
// name, so a second f(x) never doubles the number of parses to explore.
export function resolve(formula:Formula):Resolution{
  const uses=new Map(formula.symbols.map(s=>[s.written,s]));
  const readings:Reading[]=[];
  function visit(w:Written):Meaning{
    switch(w.kind){
      case "name":{
        const use=uses.get(w);
        const binder=use?.role==="binding"?w:use?.binder;
        return reference(w,use?.declaration,binder?addressOf(binder):"free."+w.name);
      }
      case "macro":{
        const term=energyTerms[w.name];
        const factor=visit(w.factor),squared=visit(w.squared);
        if(uses.get(w.factor)?.declaration?.value!==term.factor)reject(w.factor,"The first argument must refer to "+term.factor.id+".");
        if(uses.get(w.squared)?.declaration?.value!==term.squared)reject(w.squared,"The second argument must refer to "+term.squared.id+".");
        requireScalar(factor,"The first argument");
        requireScalar(squared,"The second argument");
        return {...node("macro",w,scalar,[factor,squared],term.condition),object:term.id};
      }
      case "number":return node("literal",w,scalar);
      case "symbol":if(w.name==="∞")return node("literal",w,scalar);
        return reject(w,"Supply a complete differential.");
      case "negate":case "group":{
        const inner=visit(w.body);
        return node(w.kind==="group"?"group":"negative",w,inner.shape,[inner]);
      }
      case "call":{
        const arg=visit(w.argument);
        if(w.name==="det")square(arg,"A determinant");
        else requireScalar(arg,"The function argument");
        return {...node(w.name==="det"?"determinant":"application",w,scalar,[arg],
          w.name==="ln"?"Use a positive real argument.":undefined),object:w.name};
      }
      case "pair":{
        const {left,right,op}=w;
        const group=right.kind==="script"?right.base:right;
        if(op==="adjacent"&&left.kind==="name"&&group.kind==="group"&&group.fence!=="braces"){
          const use=uses.get(left),def=use?.declaration?.value;
          if(use?.role==="free"&&(!def||def.kind==="unary"||def.kind==="typed-function")){
            if(right.kind==="script"&&right.sub)reject(right.sub,"Declare what is being indexed.");
            const exponent=right.kind==="script"?right.sup:undefined;
            const arg=visit(group);
            if(def?.kind==="typed-function"&&(def.parameters.length!==1||def.output.type.kind!=="scalar"))
              reject(left,"Use a declared function from one scalar to one scalar.");
            if(!def&&arg.shape.kind==="matrix")reject(left,"Declare the factor or operator acting on this matrix.");
            requireScalar(arg,"The function argument");
            const head=def?.kind==="unary"?def.name:def?.id??"free."+left.name;
            const applied={...node("application",{start:left.start,end:group.end},scalar,[arg]),object:head};
            const application=exponent?power(w,applied,exponent,visit):applied;
            if(def)return application;
            const factor=exponent?node("power",right,scalar,[arg,application.parts[1]!]):arg;
            const multiplied=product(w,visit(left),factor);
            readings.push({head:left,application,product:multiplied});
            return {...node("choice",w,scalar,[application,multiplied]),object:head};
          }
        }
        const a=visit(left),b=visit(right);
        if(op==="adjacent"||op==="*")return product(w,a,b);
        if(op==="/")return fraction(w,a,b);
        if(a.shape.kind!==b.shape.kind||(a.shape.kind==="matrix"&&b.shape.kind==="matrix"&&
            (a.shape.rows!==b.shape.rows||a.shape.columns!==b.shape.columns)))reject(right,
          "Both sides need the same shape. Expected "+dimensions(a.shape)+", found "+dimensions(b.shape)+".");
        return node(op==="+"?"sum":op==="-"?"difference":"equation",w,a.shape,[a,b]);
      }
      case "fraction":return fraction(w,visit(w.numerator),visit(w.denominator));
      case "matrix":{
        const cells=w.rows.flat().map(visit);
        for(const cell of cells)requireScalar(cell,"Each matrix entry");
        return node("matrix",w,matrix(w.rows.length,w.rows[0]!.length),cells);
      }
      case "root":{
        const parts=children(w).map(visit);
        for(const p of parts)requireScalar(p,"A root operand");
        const index=w.index===undefined?2:w.index.kind==="number"?Number(w.index.literal):NaN;
        const condition=!Number.isInteger(index)||index<1?"Check the index and radicand before using a real root.":
          index%2===0?"An even root needs a nonnegative real radicand.":undefined;
        return node("root",w,scalar,parts,condition);
      }
      case "script":{
        let base=visit(w.base);
        if(w.sub){
          if(base.shape.kind==="matrix")reject(w.sub,"Declare a row and a column before selecting a matrix entry.");
          const index=visit(w.sub);
          requireScalar(index,"The subscript");
          base=node("index",{start:w.start,end:w.sub.end},scalar,[base,index]);
        }
        return w.sup?power(w,base,w.sup,visit):base;
      }
      case "sum":case "integral":case "derivative":case "limit":{
        const parts=children(w).map(visit);
        for(const part of parts)requireScalar(part,"Each operand of this scalar operation");
        return node(w.kind==="sum"?"summation":w.kind,w,scalar,parts);
      }
      case "phantom":case "empty":return reject(w,"A layout slot cannot supply an operand.");
    }
  }
  try{
    const tree=visit(formula.written);
    return readings.length?{kind:"ambiguous",tree,readings:readings.sort((a,b)=>a.head.start-b.head.start)}:{kind:"resolved",tree};
  }catch(error){
    if(!(error instanceof Conflict))throw error;
    return {kind:"conflict",at:error.at,message:error.message};
  }
}

export function readNotation(source:string,names?:Vocabulary){
  const formula=readFormula(source,names);
  return formula.kind==="repair"?formula:{...formula,resolution:resolve(formula)};
}
