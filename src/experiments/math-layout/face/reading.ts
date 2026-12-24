import type { Notation } from "../cases.ts";
import { integral,operators } from "../operators.ts";
import type { Line } from "./aligned.ts";

const escape=(value:string)=>value.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const group=(s:string)=>"<mrow>"+s+"</mrow>";
const op=(value:string)=>"<mo>"+escape(value==="-"?"−":value)+"</mo>";
function atom(s:string){
  if(/^\d+$/.test(s))return "<mn>"+s+"</mn>";
  if(/^\p{Letter}$/u.test(s))return "<mi>"+escape(s)+"</mi>";
  return op(s);
}
function limits(base:string,below:string|undefined,above:string|undefined,stack:boolean){
  const left=stack?"under":"sub",right=stack?"over":"sup";
  const tag="m"+(below?left:"")+(above?right:"");
  return tag==="m"?base:`<${tag}>${base}${below??""}${above??""}</${tag}>`;
}
function fence(value:string){
  return value==="."?"":`<mo fence="true" stretchy="true">${escape(value)}</mo>`;
}

export function mathNode(n:Notation,display:boolean):string{
  const child=(x:Notation)=>mathNode(x,display);
  const small=(x:Notation)=>mathNode(x,false);
  if(typeof n==="string")return group((n.match(/\d+|./gu)??[]).map(atom).join(""));
  if("glyph" in n)return atom(n.glyph);
  if("part" in n)return child(n.notation);
  if("row" in n)return group(n.row.map(child).join(""));
  if("space" in n)return '<mspace width="0.16667em"/>';
  if("upright" in n)return '<mi mathvariant="normal">d</mi>';
  if("namedOperator" in n)return limits('<mo>lim</mo>',small(n.lower),undefined,display);
  if("fn" in n)return group(`<mi mathvariant="normal">${escape(n.fn)}</mi><mo>⁡</mo>`);
  if("phantom" in n)return "<mphantom>"+child(n.phantom)+"</mphantom>";
  if("base" in n)return limits(child(n.base),n.sub===undefined?undefined:small(n.sub),n.sup===undefined?undefined:small(n.sup),false);
  if("numerator" in n)return "<mfrac>"+small(n.numerator)+small(n.denominator)+"</mfrac>";
  if("root" in n)return n.index===undefined?"<msqrt>"+child(n.root)+"</msqrt>":
    "<mroot>"+child(n.root)+small(n.index)+"</mroot>";
  if("parentheses" in n)return group(fence("(")+child(n.parentheses)+fence(")"));
  if("fenced" in n)return group(fence(n.left)+child(n.fenced)+fence(n.right));
  if("matrix" in n){
    const rows=n.matrix.map(r=>"<mtr>"+r.map(c=>"<mtd>"+small(c)+"</mtd>").join("")+"</mtr>");
    return group(fence("[")+"<mtable>"+rows.join("")+"</mtable>"+fence("]"));
  }
  if("sumFrom" in n)return child({operator:"sum",lower:n.sumFrom,upper:n.to});
  const stack=n.limits==="stack"||n.limits===undefined&&display&&!integral(n.operator);
  const sign=`<mo largeop="true" movablelimits="false">${operators[n.operator]}</mo>`;
  return limits(sign,n.lower===undefined?undefined:small(n.lower),n.upper===undefined?undefined:small(n.upper),stack);
}

export function mathML(n:Notation,display=true){
  return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="${display?"block":"inline"}">${mathNode(n,display)}</math>`;
}
export function alignedMathML(rows:readonly Line[]){
  const tr=rows.map(line=>`<mtr><mtd>${mathNode(line.left??"",true)}</mtd><mtd>${op(line.relation)}</mtd><mtd>${mathNode(line.right,true)}</mtd></mtr>`);
  return `<math xmlns="http://www.w3.org/1998/Math/MathML" display="block"><mtable columnalign="right center left">${tr.join("")}</mtable></math>`;
}
