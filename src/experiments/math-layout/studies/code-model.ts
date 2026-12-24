import {program,type Statement} from "../passage/listing.ts";
import {evaluate,extraction} from "../night/extraction.ts";
import {trace} from "../night/heap-trace.ts";
import {LayoutGap} from "../layout-values.ts";

export function bill(columns:number,indent:2|4,price:number){
  const edit=extraction(columns,indent);
  const {subtotal,total,direct}=evaluate(price,3,5);
  if(total!==direct)throw new LayoutGap("total","The refactoring changed the result.");
  const split=edit.after.tokens.find(t=>t.id==="total.const")!.startOffset;
  function section(start:number,end:number){
    const body=edit.after.sourceText.slice(start,end).trimEnd();
    return {code:body.split("\n").map(s=>" ".repeat(indent)+s).join("\n"),
      occurrences:edit.after.tokens.filter(t=>t.startOffset>=start&&t.startOffset<end).map(t=>t.id)};
  }
  const listing=program("invoice",[
    {id:"input",code:columns>=44?"function invoice(price, quantity, shipping) {":
      "function invoice(\n"+" ".repeat(indent)+"price, quantity,\n"+" ".repeat(indent)+"shipping\n) {",name:"Inputs",value:price+", 3, 5",
      reason:"Price, quantity and shipping are direct numbers. The new name must be free in this scope."},
    {id:"product",...section(0,split),name:"Multiply",value:"subtotal = "+subtotal,
      reason:"Multiply once in the new declaration. The same three tokens used to belong to total."},
    {id:"total",...section(split,edit.after.sourceText.length),name:"Add",value:"total = "+total,
      reason:"Read the local subtotal, then add shipping. Only the multiplication moved."},
    {id:"result",code:" ".repeat(indent)+"return total;\n}",name:"Return",value:"return "+direct,
      reason:"The original calculation gives the same amount. This argument would need review for getters or calls."}
  ]);
  return {listing,edit};
}
const heapSteps={
  heap:["Input","function take(a) {\n  let i = 0, n = a.length;","Begin with a nonempty max heap. The root holds the largest value."],
  exchange:["Swap","  [a[0], a[n-1]] = [a[n-1], a[0]];","Exchange the root and the last item. Heap order may fail."],
  shrink:["Shrink","  n--;","Exclude the last position. Its value is safe from later swaps."],
  siblings:["Children","  while (2*i + 1 < n) {\n    let j = 2*i + 1;\n    if (j+1 < n && a[j+1] > a[j]) j++;","Choose the larger of the two children. Here 8 beats 5, so j becomes 2."],
  parent:["Parent","    if (a[j] <= a[i]) break;","Compare 8 with 3. The child is larger, so the loop continues."],
  sift:["Sift","    [a[i], a[j]] = [a[j], a[i]];\n    i = j;\n  }","Move 8 up and set i to 2. This position has no active children, so the loop ends."]
} as const;
export function heapListing(){
  const lines:Statement[]=trace.map(({event,order,active,compared})=>{
    const [name,code,reason]=heapSteps[event];
    const value=compared.length?"Compare "+compared.map(t=>t.value).join(" and "):
      order.slice(0,active).map(t=>t.value).join(" ")+(active<5?" | "+order[active]!.value:"");
    return {id:event,name,code,value,reason};
  });
  const last=trace.at(-1)!;
  const result=last.order[last.active]!;
  return program("heap",[...lines,{id:"result",name:"Return",code:"  return a[n];\n}",value:"return "+result.value,
    reason:"The old root is still in the array, outside the active prefix. Only the first four slots form the remaining heap."}]);
}
