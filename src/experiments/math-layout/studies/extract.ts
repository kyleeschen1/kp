import {fraction,part,row} from "../course/proof-tracks.ts";
import type {Notation} from "../cases.ts";
import {typeset} from "../face/typeset.ts";
import {prepareRelease} from "../course/release.ts";
import {LayoutGap} from "../layout-values.ts";

export const examples=[
  ["same","Same outer width"],["wide","Wide denominator"],["two","Two fractions"],["four","Four fractions"]
] as const;
export function extraction(id:string){
  const selected=examples.find(([key])=>key===id);
  if(!selected)throw new LayoutGap("example","Choose a checked extraction.");
  const n=id==="two"?2:id==="four"?4:0;
  const a=part("retain","x"),b=part("divisor",id==="wide"?"a+b+c+d":"x");
  const terms:Notation[]=[];
  for(let i=0;i<n;i++){
    if(i)terms.push("+");
    terms.push({numerator:"acpu"[i]!,denominator:"bdqv"[i]!});
  }
  const group=part("carry",n?{parentheses:row(...terms)}:"(a+b)");
  const first=fraction("bar",row(a,group),b),last=row(fraction("bar",a,b),group);
  const from=typeset(first),to=typeset(last);
  const centered=(box:typeof from)=>box.marks.map(m=>({...m,x:m.x-box.width/2}));
  const law=prepareRelease(centered(from),centered(to),{rule:"bar",carry:["carry"]});
  const assume=id==="wide"?"a + b + c + d must be nonzero.":n===4?"x, b, d, q and v must be nonzero.":
    n?"x, b and d must be nonzero.":"x must be nonzero.";
  return {id,first,last,from,to,law,assume,name:selected[1]};
}
