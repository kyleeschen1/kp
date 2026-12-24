import type { Notation } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { number } from "../night/dom.ts";
import { conditions } from "../night/market-model.ts";
import { calculusPractice } from "./calculus-practice.ts";
import { observation } from "./distributions.ts";
import type { Card } from "./drill-catalog.ts";
import { evolution } from "./dynamics-table.ts";
import { surfaces } from "./hessian-table.ts";
import { scenario } from "./market-reference.ts";
import { shapeChecks } from "./matrix-table.ts";
import type { Contrast,Option } from "./prediction.ts";
import { contrast,sampleA,sampleB } from "./sampling.ts";

export type Fresh={item:Contrast;formula?:Notation;values?:Record<string,string>};
const rounded=(v:number)=>number(v,3);
export const variants=4;

function matrix(id:string,i:number):Fresh{
  const [A,B]=[["23","31"],["32","23"],["22","22"],["33","21"]][i]!;
  const reading=shapeChecks(A!,B!).find(r=>r.id===id)!;
  const shape=(label:string)=>label[0]+" × "+label[1];
  const alternative=reading.outcome==="Undefined"?shape(A!):reading.outcome==="1 × 1"?"Undefined":"1 × 1";
  const given=id==="inverse"?" Assume full rank.":id==="quadratic"?" Give v "+A![1]+" entries.":"";
  const item:Contrast={tests:"Matrix operations · Check dimensions",
    question:`A is ${shape(A!)} and B is ${shape(B!)}.${given} What is the output shape?`,
    correct:[reading.outcome,reading.reason],
    alternatives:[[alternative,id==="sum"?"Each row and column must match.":"Check the inner dimensions and count the surviving rows and columns."]]};
  return {item,formula:reading.formula,values:{A:A!,B:B!}};
}
function height(id:string,i:number):Fresh{
  const s=surfaces.find(r=>r.id===id)!;
  const t=[25,50,75,100][i]!,axis=i===3?"both":"y",point=s.slice(t/100,axis);
  const actual=number(point.height,8),estimate=number(point.estimate,8);
  const miss=actual!==estimate?estimate:actual==="0"?"1":number(-point.height,8);
  const item:Contrast={tests:"Curvature · Evaluate the full function",
    question:`What is the height at (${point.x}, ${point.y})?`,
    correct:[actual,`Substitute x = ${point.x} and y = ${point.y}. The quadratic prediction is ${estimate}. ${s.reason}`],
    alternatives:[[miss,actual!==estimate?"That is the quadratic prediction. Check for a higher power.":"Check signs and include every term that survives at this point."]]};
  return {formula:s.notation,item,values:{t:String(t),axis}};
}
function score(id:string,i:number):Fresh{
  const x=(id==="indicator"?[0,.5,1,2]:id==="fixed"?[3,2,4,3.5]:[1,3.5,7,-1])[i]!;
  const r=observation(id,x);
  const outside="Outside the support",constant="No score because the spread is zero";
  const correct:Option=r.kind==="outside"?[outside,"The support is "+r.law.support.toLowerCase()+"."]:
    r.kind==="constant"?[constant,"Every outcome is the mean. The standard deviation is zero."]:
      ["z ≈ "+rounded(r.z),`Subtract ${r.law.mean} from ${number(x)}, then divide by the standard deviation of about ${rounded(r.sd)}.`];
  const error:Option=r.kind==="scored"?["z ≈ "+rounded(-r.z),"Check which value you subtract from which."]:
    ["z = 0","A score of zero needs a supported observation at the mean and positive spread."];
  const alternatives:Option[]=[error];
  if(r.kind!=="outside")alternatives.push([outside,"This value is within the support."]);
  if(r.kind!=="constant")alternatives.push([constant,r.law.variance?"This population has positive spread.":"Check whether the observation itself is possible first."]);
  return {item:{tests:"Standardization · Check support before computing",
    question:`For x = ${number(x)}, which conclusion applies first? Round scores to three decimals.`,correct,alternatives},values:{x:String(x)}};
}
function spread(id:string,i:number):Fresh{
  const B=sampleB.map((x,j)=>j===0?x+i:x),given=id==="one"?"Against a fixed benchmark of 12.":
    id==="paired"?"Readings in the same position come from the same subject.":"The two samples are independent.";
  const r=contrast(id,sampleA,B),alt=contrast(id==="welch"?"paired":"welch",sampleA,B);
  const question=`${given} A = (${sampleA.join(", ")}), B = (${B.join(", ")}). Which standard error fits, to three decimals?`;
  return {item:{tests:"Sampling designs · Identify the units",question,correct:[rounded(r.se),r.details],
    alternatives:[[rounded(alt.se),"That answer uses a different sampling design. "+alt.details]]}};
}

function prices(id:string,i:number):Fresh{
  const shock=i%2?"demand":"cost",at=i<2?500:1000;
  const {A,m}=conditions(shock,at/1000);
  const {current,text}=scenario(id,shock,at/1000);
  const question=`A = ${A} and m = ${m}. Can you determine a market price? If so, choose it.`;
  const missing="Insufficient information";
  const correct:Option=current.kind==="conditional"?[missing,text]:[number(current.P),text];
  const choices:Option[]=[[String(m),"Check whether price equals marginal cost."],
    [number((A+m)/2),"That uses a single seller’s choice."],[missing,"The homogeneous demand and the seller rule give a price here."]];
  return {item:{tests:"Market power · Recover the price",question,correct,alternatives:choices.filter(([v])=>v!==correct[0])},
    values:{shock,at:String(at)}};
}

function behavior(id:string,i:number):Fresh{
  const rate=[1,1.5,2,2.5][i]!,time=1;
  const r=evolution(id,rate),point=r.at(time);
  const alt=evolution(id==="free"?"critical":"free",rate);
  const item:Contrast={tests:"Differential equations · Identify a solution",
    question:`At rate r = ${rate} per second, which value is closest to y(1)?`,
    correct:[rounded(point.y),r.law.claim+" The slope there is about "+rounded(point.v)+"."],
    alternatives:[[rounded(alt.at(time).y),"That value comes from the "+alt.law.name.toLowerCase()+" solution."]]};
  return {formula:r.law.equation,item,values:{rate:String(rate),at:"125"}};
}

export function fresh(card:Card,i:number):Fresh{
  if(!Number.isInteger(i)||i<0||i>=variants)throw new LayoutGap("case","Choose a listed practice case.");
  const id=card.item.id;
  switch(card.page.table.id){
    case "rules":return calculusPractice(id,i);
    case "operations":return matrix(id,i);
    case "hessian":return height(id,i);
    case "distributions":return score(id,i);
    case "design":return spread(id,i);
    case "markets":return prices(id,i);
    case "dynamics":return behavior(id,i);
    default:throw new LayoutGap("table","Supply an example generator for this reference.");
  }
}
