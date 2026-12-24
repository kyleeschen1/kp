import type { Notation as N } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { splitMs,distributionMs } from "../lesson-time.ts";
import { product,impact } from "../night/matrix-example.ts";
import { partition,type Side } from "../night/block-model.ts";
import { aligned,type Line } from "../face/aligned.ts";
import { extent,type Box } from "../face/box.ts";
import { typeset } from "../face/typeset.ts";

export type Cell=typeof product.cells[number];
export type Choice={cell:Cell;k:number;split:1|2;numeric:boolean;weight:0|1};
type Entry=Cell["row"]["entries"][number];
export const cells=product.cells;
const part=(id:string,notation:N):N=>({part:id,notation});
const row=(...items:N[]):N=>({row:items});
const label=(base:string,i:number):N=>({base,sub:String(i+1)});
const coordinate=(base:string,i:number,j:number):N=>({base,sub:String(i+1)+String(j+1)});
export const cellName=(cell:Cell)=>"c"+String.fromCharCode(8321+cell.rowIndex,8321+cell.columnIndex);
function sum(terms:N[]):N{
  return row(...terms.flatMap((term,i)=>i?["+",term]:[term]));
}
function literal(x:number):N{return x>=0?String(x):{parentheses:String(x)};}
function point(box:Box,ids:readonly string[]){
  const group=box.marks.filter(m=>m.roles.some(role=>ids.includes(role)));
  if(!group.length)throw new LayoutGap(ids.join(","),"Name every cell in the block.");
  return extent(group);
}

function factor(side:Side,c:Choice,read:(entry:Entry)=>number){
  const parts=side==="A"?product.leftParts:product.rightParts;
  const matrix=parts.rows.map((r,i)=>r.entries.map((entry,j)=>part(entry.id,
    c.numeric?String(read(entry)):coordinate(side.toLowerCase(),i,j))));
  const box=typeset({matrix},{path:side});
  const blocks=partition(c.split,c.split).map(({columns,rows},i)=>{
    const entries=(side==="A"?columns:rows).flatMap(group=>group.entries);
    const ids=entries.map(e=>e.id);
    const ink=point(box,ids);
    const bounds={left:ink.left-.3,right:ink.right+.3,top:ink.top-.13,bottom:ink.bottom+.13};
    const name=side+String.fromCharCode(8321+i);
    const shape=side==="A"?[parts.rows.length,columns.length]:[rows.length,parts.columns.length];
    const title=typeset(part(name,label(side,i)),{path:name});
    return {i,ids,bounds,name,title,shape:shape.join(" × "),entries};
  });
  const a=blocks[0]!.bounds,b=blocks[1]!.bounds;
  const edge=side==="A"?(a.right+b.left)/2:(a.bottom+b.top)/2;
  return {box,blocks,edge,side};
}
export type Factor=ReturnType<typeof factor>;

export function calculation(c:Choice){
  if(!cells.includes(c.cell))throw new LayoutGap("result","Choose a result from this product.");
  const {cell,k}=c,pairs=cell.dot.pairs;
  const chosen=pairs[k];
  if(!chosen)throw new LayoutGap("k","Pick one term of the scalar product.");
  const {value}=impact(0,c.weight);
  const A=factor("A",c,value),B=factor("B",c,value);
  const contributions=A.blocks.map(group=>pairs.filter(pair=>group.entries.includes(pair.left)));
  const subtotals=contributions.map(terms=>terms.reduce((n,t)=>n+value(t.product),0));
  const i=cell.rowIndex,j=cell.columnIndex;
  const named=pairs.map((pair,h)=>part("named."+h,row(
    part("named."+pair.left.id,coordinate("a",i,h)),part("named."+pair.right.id,coordinate("b",h,j)))));
  const work=contributions.map((terms,h)=>part("group."+h,{parentheses:sum(terms.map(pair=>
    part("term."+pair.index,row(literal(value(pair.left)),"⋅",literal(value(pair.right))))))}));
  const rows:Line[]=[
    {id:"product",left:"C",relation:"=",right:"AB"},
    {id:"block",relation:"=",right:sum(A.blocks.map(b=>part("block."+b.i,row(label("A",b.i),label("B",b.i)))))},
    {id:"element",left:coordinate("c",i,j),relation:"=",right:sum(named)},
    {id:"values",relation:"=",right:sum(work)},
    {id:"partials",relation:"=",right:sum(subtotals.map((n,h)=>part("partial."+h,literal(n))))},
    {id:"total",relation:"=",right:part(cell.id,String(value(cell.result)))}
  ];
  return {A,B,rows,alignment:aligned(rows),subtotals,result:value(cell.result),chosen,
    left:value(chosen.left),right:value(chosen.right),term:value(chosen.product),group:k<c.split?0:1};
}

export const steps=["Entries","Divide","Blocks","Open 2","Return"];
export const intervals=[splitMs,distributionMs,splitMs,splitMs];
const curve=(t:number)=>t*t*(3-2*t);
export function motion(p:number){
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("time","Choose a position from 0 to 1.");
  const beat=p*4;
  const fraction=(from:number)=>curve(Math.min(1,Math.max(0,beat-from)));
  return {divide:fraction(0)-fraction(3),fold:[fraction(1)-fraction(3),fraction(1)-fraction(2)]};
}
export function foldPose(bounds:Factor["blocks"][number]["bounds"],label:Box,t:number){
  if(!Number.isFinite(t)||t<0||t>1)throw new LayoutGap("fold","Choose a fold between zero and one.");
  const {left,right,top,bottom}=bounds;
  const cx=(left+right)/2,h=bottom-top;
  // Two nonintersecting portions of the same reserved slot change size.
  // No entry ever has to pass through the name that will replace it.
  const ink=extent(label.marks);
  const nameScale=Math.min(1.2,(right-left)/(ink.right-ink.left),h/(ink.bottom-ink.top));
  const size=t*nameScale;
  return {content:{scale:1-t,x:cx*t,y:top*t},
    label:{scale:size,x:cx-size*(ink.left+ink.right)/2,y:bottom-t*h/2-size*(ink.top+ink.bottom)/2}};
}
