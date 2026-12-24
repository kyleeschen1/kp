import {blank} from "../course/recall.ts";
import {part,row} from "../course/proof-tracks.ts";
import {separate,transfer} from "../night/substitution.ts";
import {LayoutGap} from "../layout-values.ts";
import type {Match} from "./rule-match.ts";

export const modes=["cloze","relationship","transfer"] as const;
export type Mode=typeof modes[number];
export const names={cloze:"Fill a gap",relationship:"Explain the connection",transfer:"Try a new example"};
export function challenge(item:Match,mode:Mode){
  const source=mode==="transfer"?separate(transfer):item.split;
  const {r,a,numerator}=source;
  const complete=row(numerator,"=",a===1?"":String(a),"q′",r<0?"-":"+",part("lost",String(Math.abs(r))));
  switch(mode){
    case "cloze":return {mode,formula:blank(complete,"lost"),prompt:"What constant completes the identity?",
      labels:["Missing number"],values:[r],answer:complete,
      reason:"Differentiate the denominator. Its derivative is 2x + 2. Compare the two constant terms."};
    case "relationship":return {mode,formula:row({numerator,denominator:"q"},"-",part("logRate",{numerator:"q′",denominator:"q"}),"=B",{numerator:"1",denominator:"q"}),
      prompt:"R has derivative 1/q. What multiplier B of R must accompany ln q in a primitive?",
      labels:["Multiplier B"],values:[r],answer:row("B=",String(r)),
      reason:"After differentiating ln q, subtract its numerator from the given one. The difference is the coefficient of 1/q and therefore of R."};
    case "transfer":return {mode,formula:row({operator:"int"},{numerator,denominator:"q"},{space:"thin"},"dx"),
      prompt:"Find a primitive of this new integrand on your own. Give the coefficients in A ln q + B R + C.",
      labels:["A","B"],values:[a,r],answer:complete,
      reason:"Match the x term first. Then compare constants. Differentiating the two terms must return the entire numerator."};
  }
}
export function check(card:ReturnType<typeof challenge>,inputs:readonly string[]){
  if(inputs.length!==card.values.length)throw new LayoutGap("answer","Supply one answer for each field.");
  const entries=inputs.map(s=>s.trim().replace("−","-"));
  const invalid=entries.findIndex(v=>!/^[-+]?(?:\d{1,6}(?:\.\d{1,6})?|\.\d{1,6})$/.test(v));
  if(invalid>=0)return {kind:"repair",index:invalid,message:"Enter a signed number in each field."} as const;
  const wrong=entries.findIndex((v,i)=>Number(v)!==card.values[i]);
  if(wrong>=0)return {kind:"retry",index:wrong,message:card.mode==="transfer"&&wrong===0?
    "First match the coefficient of x. A multiplies the entire inner derivative.":
    card.mode==="relationship"?"Differentiate each term of the proposed primitive, then subtract the logarithm’s contribution.":
    "Compare constants after accounting for the multiple of the whole derivative. Keep the sign."} as const;
  return {kind:"correct",message:"That works. "+card.reason} as const;
}
