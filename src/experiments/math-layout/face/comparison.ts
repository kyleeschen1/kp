import { cases,slotChecks,tex,type Specimen } from "../cases.ts";
import { enclosureCases } from "../enclosure-cases.ts";
import { operatorCases } from "../operator-cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { calculation,cells } from "../course/line-model.ts";
import { aligned,linesTex,type Line } from "./aligned.ts";
import { composeBox } from "./box.ts";
import { em } from "./math-face.ts";
import { mathML,alignedMathML } from "./reading.ts";
import { tallCases } from "./tall-cases.ts";
import { typeset,type TypeOptions } from "./typeset.ts";
import {adversarial} from "./adversarial.ts";

export const packs={operators:"Large operators",stress:"Stress cases",tall:"Tall structures",mixed:"Enclosures",original:"Original sheet",lines:"Derivations"};
export type Pack=keyof typeof packs;
type Formula={id:string;title:string;question:string;pack:Pack}&(
  | {kind:"formula";input:Specimen["notation"]}
  | {kind:"lines";input:readonly Line[]}
);
function formulas(pack:Pack,list:readonly Specimen[]):Formula[]{
  return list.map(({id,title,question,notation})=>({id:pack+"-"+id,title,question,pack,kind:"formula",input:notation}));
}

const quotient:Line[]=[
  {id:"before",left:"y",relation:"=",right:{numerator:"x-1",denominator:{root:"x+1"}}},
  {id:"times",left:{row:["y",{root:"x+1"}]},relation:"=",right:"x-1"},
  {id:"plus",left:"x",relation:"=",right:{row:["1+y",{root:"x+1"}]}}
];

export const comparisons:readonly Formula[]=[
  ...formulas("stress",adversarial),
  ...formulas("operators",operatorCases),...formulas("tall",tallCases),
  ...formulas("mixed",enclosureCases),...formulas("original",[...cases,...slotChecks]),
  {id:"lines-quotient",pack:"lines",kind:"lines",title:"A quotient with a root",input:quotient,
    question:"Assume x > −1. Compare each baseline and the distance from the root to the fraction bar."},
  {id:"lines-matrix",pack:"lines",kind:"lines",title:"From blocks to a cell",
    input:calculation({cell:cells[4]!,k:2,split:2,numeric:false,weight:0}).rows,
    question:"Compare the two levels of indexing and the spacing between successive relations."}
];

export type ComparisonSettings=Omit<TypeOptions,"display"|"path">;
export function prepareComparison(id:string,display:boolean,options:ComparisonSettings={}){
  const sample=comparisons.find(s=>s.id===id);
  if(!sample)throw new LayoutGap("sample","Choose a listed expression.");
  if(sample.kind==="formula"){
    const n=sample.input;
    return {sample,source:tex(n),math:mathML(n,display),box:typeset(n,{angles:"long",...options,display})};
  }
  const lines=sample.input;
  const {box}=aligned(lines,"lines",options);
  // A standalone derivation anchors on line one. Inside an aligned math
  // environment center the stack on the axis of its surrounding expression.
  const y=(box.rise-box.depth)/2-em("AxisHeight");
  return {sample,source:linesTex(lines),math:alignedMathML(lines),box:composeBox(box.width,[[box,0,y]])};
}

export type Slot={width:number;rise:number;depth:number};
export const measures=["width","rise","depth"] as const;
export function distance(a:Slot,b:Slot){
  const delta=measures.map(key=>({key,change:a[key]-b[key]}));
  if(delta.some(d=>!Number.isFinite(d.change)))throw new LayoutGap("comparison","Measure both complete layout boxes first.");
  return delta.sort((x,y)=>Math.abs(y.change)-Math.abs(x.change))[0]!;
}
