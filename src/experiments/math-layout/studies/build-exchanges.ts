import {readNotation} from "../latex/notation.ts";
import {projectMath} from "../latex/projection.ts";
import type {Written} from "../latex/written.ts";
import {typeset} from "../face/typeset.ts";
import {face} from "../face/math-face.ts";
import {glyphPath} from "../face/paint.ts";
import {LayoutGap} from "../layout-values.ts";
import type {Notation} from "../cases.ts";
import {byMetrics,type Book,type Item,type Packet} from "./exchanges.ts";
import {explicitSpaces} from "../latex/spaces.ts";

export const polynomial="1+2x+x^2+3x^3+x^4+4x^5+x^6+2x^7";

function terms(node:Written):Written[]{
  return node.kind==="pair"&&node.op==="+"?[...terms(node.left),...terms(node.right)]:[node];
}
function degree(node:Written):number{
  if(node.kind==="number"&&/^[1-9]\d*$/.test(node.literal))return 0;
  if(node.kind==="name"&&node.name==="x")return 1;
  if(node.kind==="pair"&&node.op==="adjacent"&&node.left.kind==="number"&&degree(node.left)===0)return degree(node.right);
  if(node.kind==="script"&&node.base.kind==="name"&&node.base.name==="x"&&!node.sub&&
    node.sup?.kind==="number"&&/^[2-9]$/.test(node.sup.literal))return Number(node.sup.literal);
  throw new LayoutGap("source."+node.start,"Use positive monomials of distinct degree, with x as the only variable.");
}
export function parseSum(source=polynomial){
  const input=readNotation(source);
  if(input.kind!=="read"||input.resolution.kind!=="resolved"||input.value.kind!=="scalar-expression")
    throw new LayoutGap("sum","Provide the checked scalar sum.");
  const space=explicitSpaces(input.written)[0];
  if(space)throw new LayoutGap("source."+space.start,"Use the uniform spacing of this exchange plan.");
  const members=terms(input.written).map(w=>({
    id:"term."+w.start+"."+w.end,label:source.slice(w.start,w.end),degree:degree(w),notation:projectMath(w,false)
  }));
  if(members.length!==8||members.some((v,i)=>i!==v.degree))
    throw new LayoutGap("order","Give the eight ascending degrees from zero through seven once each.");
  return {source,members};
}

export function measures({source,members}:ReturnType<typeof parseSum>):Book{
  const shapes:Record<string,string>={};
  function box(id:string,label:string,n:Notation):Item{
    const {marks,width,rise,depth}=typeset(n,{path:id});
    const reading=label.replace(/(\d)x/,"$1 times x").replace("^"," to the power ");
    return {id,label,width,rise,depth,reading,marks:marks.map(m=>{
      if(m.kind!=="glyph"||m.assembly||m.glyph.angle)throw new LayoutGap(m.id,"Prepare simple polynomial ink.");
      const k=m.size/face.units;
      shapes[m.glyph.id]??=glyphPath(m.glyph,m.id);
      return {id:m.id,glyph:m.glyph.id,transform:`translate(${m.x} ${m.y}) scale(${k} ${-k})`};
    })};
  }
  const items=members.map(m=>box(m.id,m.label,m.notation));
  const plus=box("join","+","+");
  for(let i=1;i<members.length;i++){
    const id="join."+i;
    items.push({...plus,id,marks:plus.marks.map(m=>({...m,id:id+"."+m.id}))});
  }
  const moves:Book["moves"]=[],orders:number[][]=[];
  const order=members.map((_,i)=>i);
  const record=()=>orders.push(order.flatMap((v,i)=>i?[members.length+i-1,v]:[v]));
  record();
  // Only adjacent positions exchange. The addition signs belong to their
  // slots, so each state still contains exactly seven connective marks.
  for(let i=0;i<members.length;i++)for(let j=members.length-1;j>i;j--){
    const left=order[j-1]!,right=order[j]!;
    moves.push({left,right});order[j-1]=right;order[j]=left;
    record();
  }
  const width=typeset(projectRow(members.map(m=>m.notation))).width;
  const space=(width-items.reduce((sum,item)=>sum+item.width,0))/(items.length-1);
  if(!(space>0&&Number.isFinite(space)))throw new LayoutGap("plus","Check the binary spacing in the source.");
  return {source,items,shapes,width,space,rise:Math.max(...items.map(m=>m.rise)),
    depth:Math.max(...items.map(m=>m.depth)),orders,moves};
}
function projectRow(items:Notation[]):Notation{
  return {row:items.flatMap((n,i)=>i?["+",n]:[n])};
}
export function compileExchanges():Packet{
  const book=measures(parseSum());
  return {book,positions:byMetrics(book)};
}
