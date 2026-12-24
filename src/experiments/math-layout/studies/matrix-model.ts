import {MatrixProductGap} from "../../../math/matrix-product.ts";
import {partition,sub} from "../night/block-model.ts";
import {select,terms} from "../night/depth-product.ts";
import {impact,product} from "../night/matrix-example.ts";
import {number} from "../night/dom.ts";

export type Focus={i:number;k:number;j:number};
export const initial:Focus={i:1,k:2,j:1};
export function choose(which:"A"|"B"|"C",r:number,c:number,previous:Focus):Focus{
  const active=which==="A"?{...previous,i:r,k:c}:which==="B"?{...previous,k:r,j:c}:{...previous,i:r,j:c};
  select(active.i,active.k,active.j);
  return active;
}

const factor=(n:number)=>n<0?"("+number(n)+")":number(n);
export function readMatrix({i,k,j}:Focus,cutA:number,cutB:number,edit:0|1,weight:0|1){
  const {selected,dot,layer}=select(i,k,j);
  const {value,change}=impact(edit,weight);
  const {cell,pair}=selected;
  const partitions=partition(cutA,cutB,value);
  const partials=partitions.map(group=>group.contributions.find(c=>c.cell===cell)!);
  const values=dot.map(d=>value(d.pair.product));
  const sum=values.reduce((a,b)=>a+b,0);
  if(sum!==value(cell.result)||partials[0]!.sum+partials[1]!.sum!==sum||
    partials.flatMap(p=>p.pairs).some((q,h)=>q!==dot[h]!.pair)||!layer.includes(selected))
    throw new MatrixProductGap("Use the same entries in every reading.");
  const effect=change(cell);
  const explain=effect.role==="outside"?"Row 1 never uses a₂₃. That edit cannot affect this output.":
    effect.role==="zero"?"Row 2 uses a₂₃. Its partner b₃₂ is zero, so the contribution stays zero.":
    "Row 2 uses a₂₃ with weight "+number(value(effect.term!.right))+".";
  const c="c"+sub(i)+sub(j);
  const productText=dot.map(({pair:p})=>factor(value(p.left))+" × "+factor(value(p.right)));
  const layers=terms.map(t=>({term:t,amount:value(t.pair.product),inRow:t.i===i,inColumn:t.j===j,
    inLayer:t.k===k,inDot:t.cell===cell,exact:t===selected}));
  return {cell,pair,value,effect,explain,partitions,partials,values,sum,c,productText,layers,
    name:"a"+sub(i)+sub(k)+" × b"+sub(k)+sub(j),block:k<cutA?0:1};
}
export const matrices=[
  {name:"A",matrix:product.left},
  {name:"B",matrix:product.right},
  {name:"C",matrix:product.result}
] as const;
