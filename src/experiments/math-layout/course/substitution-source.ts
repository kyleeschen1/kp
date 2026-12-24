import { LayoutGap } from "../layout-values.ts";
import { countFields,decoded,numeric,sequence,sourceFields } from "./author-source.ts";
import { match,names,type Dummy } from "./chain-example.ts";
import type { Contrast } from "./prediction.ts";
import { suggested } from "./lesson.ts";

export const background=["power","sine","chain"] as const;
export const stages=[...background,"predict","substitute","verify"] as const;
export type Stage=typeof stages[number];
type Known=typeof background[number];
type Factor=ReturnType<typeof match>["id"];
export type Sequence=Readonly<{
  version:1;knows:readonly Known[];symbol:Dummy;factor:Factor;steps:readonly Stage[];at:number;
}>;
const spec:Record<Stage,{name:string;after:readonly Stage[]}>={
  power:{name:"Differentiate the inside",after:[]},
  sine:{name:"Recognize cosine",after:[]},
  chain:{name:"Put the rates together",after:["power","sine"]},
  predict:{name:"Choose the match",after:["power","chain"]},
  substitute:{name:"Change the variable",after:["sine","predict"]},
  verify:{name:"Check the result",after:["substitute"]}
};
export const stageName=(key:Stage)=>spec[key].name;

function list<K extends string>(value:unknown,path:string,keys:readonly K[]){
  if(!Array.isArray(value)||value.length>keys.length)
    throw new LayoutGap(path,"Use a list of at most "+keys.length+" entries.");
  return value.map((v:unknown,i)=>{
    const key=keys.find(k=>k===v);
    if(!key)throw new LayoutGap(path+"["+i+"]","Choose from "+keys.join(", ")+".");
    return key;
  });
}

export function parseSequence(raw:string):Sequence{
  const fields=["version","knows","steps","symbol","factor","at"];
  const plan=sourceFields(raw,fields);
  countFields(raw,fields.length);
  if(plan["version"]!==1)throw new LayoutGap("version","Use lesson version 1.");
  const knows=list(plan["knows"],"knows",background);
  if(new Set(knows).size!==knows.length)throw new LayoutGap("knows","Name a familiar rule only once.");
  const symbol=names.find(v=>v===plan["symbol"]);
  if(!symbol)throw new LayoutGap("symbol","Use u, w or t. Keep x for the original variable.");
  const factor=plan["factor"];
  if(typeof factor!=="string")throw new LayoutGap("factor","Choose exact, scaled or extra.");
  const at=numeric(plan["at"],"at");
  const order=list(plan["steps"],"steps",stages);
  const steps=sequence<Stage>(order,"verify",at,key=>({...spec[key],missing:[]}),knows);
  return Object.freeze({version:1,knows:Object.freeze(knows),symbol,factor:match(factor).id,steps,at});
}

export function trial(knows:readonly Known[]=[],symbol:Dummy="u",factor:Factor="extra"){
  return parseSequence(JSON.stringify({version:1,knows,symbol,factor,
    steps:stages.filter(s=>!knows.some(k=>k===s)),at:0}));
}

export function sequenceLink(plan:Sequence,read:boolean){
  return "?view=author-trial"+(read?"&read=student":"")+"#"+encodeURIComponent(JSON.stringify(plan));
}
export function decodeSequence(hash:string){return parseSequence(decoded(hash));}

export function compareCost(plan:Sequence){
  const spring=suggested("drive","equation");
  const bytes=(value:unknown)=>new TextEncoder().encode(JSON.stringify(value)).byteLength;
  const size=(value:Sequence|typeof spring)=>({steps:value.steps.length,fields:Object.keys(value).length,bytes:bytes(value)});
  return {current:size(plan),spring:size(spring)};
}

export function prediction(plan:Sequence):Contrast{
  const m=match(plan.factor),d="d"+plan.symbol;
  const key=m.rest?"extra":m.scale===1?"exact":"scaled";
  const options={
    exact:["Replace the entire factor times dx by "+d+".","The full factor would have to be exactly 2x."],
    scaled:["Use one half of "+d+".","Half of 2x is x. That matches only the factor x."],
    extra:["Use "+d+" and keep a separate integral.","A separate integral is needed only when something remains after matching a constant multiple of 2x."]
  } as const;
  const why={exact:"The whole factor is 2x. It supplies the derivative exactly.",
    scaled:"The factor is x, so x dx is half the differential.",
    extra:"Split the factor at the plus sign. Only the 2x goes into the differential. The 1 still multiplies cosine."};
  return {tests:"Substitution · Identify the inner derivative",question:`Let ${plan.symbol} = x² + 1. How should we handle the factor ${m.label}?`,
    correct:[options[key][0],why[key]],alternatives:Object.values(options).filter(pair=>pair!==options[key])};
}
