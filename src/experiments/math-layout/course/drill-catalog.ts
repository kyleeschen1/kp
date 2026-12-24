import { LayoutGap } from "../layout-values.ts";
import { calculusTable } from "./calculus-table.ts";
import { distributions } from "./distributions.ts";
import { dynamics } from "./dynamics-table.ts";
import { hessianTable } from "./hessian-table.ts";
import { markets } from "./market-reference.ts";
import { matrixTable } from "./matrix-table.ts";
import { designs } from "./sampling.ts";
import { selectedRow,type Cell,type Reference } from "./reference.ts";
import type { Contrast } from "./prediction.ts";

type Series={title:string;view:string;table:Reference;intro:string;given:(cells:readonly Cell[])=>Cell[]};
export function series(reverse=false):readonly Series[]{
  return [
    {title:"Calculus",view:"rules",table:calculusTable(reverse),intro:"Read primes as derivatives with respect to x.",
      given:c=>[c[reverse?1:0]!,c[2]!]},
    {title:"Matrix operations",view:"linear",table:matrixTable,intro:"Use real matrices and column vectors.",given:()=>[]},
    {title:"Hessians",view:"linear",table:hessianTable,intro:"Consider the stationary point at the origin.",given:c=>[c[0]!]},
    {title:"Distributions",view:"probability",table:distributions,intro:"Use the convention in this model.",given:c=>[c[3]!]},
    {title:"Sampling designs",view:"probability",table:designs,intro:"Compare means. For pairs use D = B − A.",given:c=>[c[0]!,c[2]!]},
    {title:"Markets",view:"models",table:markets,
      intro:"For identical goods use P = A − Q, constant marginal cost m, no fixed cost and no capacity limits. Two firms move simultaneously.",
      given:c=>[c[0]!]},
    {title:"Differential equations",view:"models",table:dynamics,intro:"Take the rate r to be positive.",given:c=>[c[1]!]}
  ];
}
export function card(key:string,id:string,reverse=false){
  const page=series(reverse).find(s=>s.table.id===key);
  if(!page)throw new LayoutGap(key,"Choose a listed reference.");
  const {table,view}=page,item=selectedRow(table,id);
  const given=page.given(item.cells);
  // The uniform interval and the fixed value would spell out the answer.
  if(key==="distributions"&&(id==="uniform"||id==="fixed")){
    given[0]="The mean is "+item.cells[1]+" and the variance is "+item.cells[2]+".";
  }
  const params=new URLSearchParams({view,row:id,column:String(item.recall.column),
    ...view==="rules"?{direction:reverse?"reverse":"forward"}:{table:key}});
  function explanation(values:Record<string,string>={}){
    const address=new URLSearchParams(params);
    for(const [key,v] of Object.entries(values))address.set(key,v);
    return "?"+address+"#row-explanation";
  }
  return {page,item,given,explanation};
}

export type Card=ReturnType<typeof card>;
export function distinction({page,item}:Card,variant:number):Contrast{
  const [trap,why]=item.trap;
  const useTrap=(item.id.length+variant)%2===0;
  const yes="It holds under these assumptions.",no="There is a flaw in the reasoning.";
  return {tests:page.title+" · Check the claim",question:useTrap?trap:item.claim,
    correct:useTrap?[no,why]:[yes,item.claim+" Compare this tempting shortcut. “"+trap+"” "+why],
    alternatives:useTrap?[[yes,"Look for a case where the conclusion fails."]]:
      [[no,"Read the assumptions again and compare the conclusion with the shortcut."]]};
}
