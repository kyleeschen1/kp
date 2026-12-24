import { MatrixProductGap } from "../../../math/matrix-product.ts";
import { impact, product } from "./matrix-example.ts";

const {leftParts,rightParts} = product;
export const {value}=impact(0,0);

export function partition(afterA:number, afterB:number,read=value) {
  for (const [name,cut,length] of [["A",afterA,leftParts.columns.length],["B",afterB,rightParts.rows.length]] as const) {
    if (!Number.isInteger(cut)||cut<=0||cut>=length)
      throw new MatrixProductGap("Split "+name+" strictly inside the shared dimension.");
  }
  // Reject even when the total inner dimension still agrees.
  if (afterA!==afterB)
    throw new MatrixProductGap("A₁ has "+afterA+" columns. B₁ has "+afterB+" row"+(afterB===1?"":"s")+
      ". Their product is undefined. The original split is still on screen.");
  return [0,afterA].map((begin,i)=>{
    const end=i===0?afterA:leftParts.columns.length;
    const columns=leftParts.columns.slice(begin,end), rows=rightParts.rows.slice(begin,end);
    const contributions=product.cells.map(cell=>{
      const pairs=cell.dot.pairs.slice(begin,end);
      return {cell,pairs,sum:pairs.reduce((n,pair)=>n+read(pair.product),0)};
    });
    return {columns,rows,contributions};
  });
}

export const blocks=partition(2,2);
export const sub=(n:number)=>String.fromCharCode(8321+n);
export const nameOf=(row:number,col:number)=>"a"+sub(row)+sub(col);
export type Grouping="rows"|"columns"|"blocks";
export type Side="A"|"B";
export function groups(side:Side,mode:Grouping,shared=blocks){
  const parts=side==="A"?leftParts:rightParts;
  if(mode==="blocks")return shared.map(({columns,rows},i)=>({
    id:side+sub(i),name:side+sub(i),entries:(side==="A"?columns:rows).flatMap(x=>x.entries)
  }));
  return parts[mode].map(x=>({id:x.id,name:(mode==="rows"?"R":"C")+sub(x.index),entries:x.entries}));
}

export const stops=["Entries","Rows","Cols","Blocks","Open","Return"];
const ease=(t:number)=>t*t*(3-2*t);
export function fold(p:number):{kind:Grouping;amount:(i:number)=>number} {
  if (!Number.isFinite(p)||p<0||p>1)throw new MatrixProductGap("Use a position from zero to one.");
  const beat=p*5;
  // Pass through the common entry view when the two partitions overlap.
  if(beat<1.5)return {kind:"rows",amount:()=>ease(beat<1?beat:3-2*beat)};
  if(beat<2.5)return {kind:"columns",amount:()=>ease(1-2*Math.abs(beat-2))};
  return {kind:"blocks",amount:i=>ease(beat<3?2*beat-5:Math.min(1,Math.max(0,(i===1?4:5)-beat)))};
}
