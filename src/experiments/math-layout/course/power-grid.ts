import { LayoutGap } from "../layout-values.ts";
import { distributionMs,splitMs } from "../lesson-time.ts";
import { exp,part,row } from "./catalog.ts";
import type { Proof } from "./proof-tracks.ts";

export const dimensions=[4,8,12,16] as const;
export const scopes=["cell","row","all"] as const;
export type Scope=typeof scopes[number];
export type Spot={m:number;n:number};
export type Grid={size:number;scope:Scope;chosen:Spot};

export function checkedGrid(size:number,scope:string,m:number,n:number):Grid{
  if(!dimensions.some(d=>d===size))throw new LayoutGap("size","Choose 4, 8, 12 or 16.");
  const value=scopes.find(s=>s===scope);
  if(!value)throw new LayoutGap("scope","Choose the entry, row or table.");
  if(!Number.isInteger(m)||!Number.isInteger(n)||m<1||n<2||m>size||n>size+1)
    throw new LayoutGap("entry","Choose powers in the table.");
  return {size,scope:value,chosen:{m,n}};
}
export function participates(grid:Grid,spot:Spot){
  return grid.scope==="all"||grid.chosen.m===spot.m&&(grid.scope==="row"||grid.chosen.n===spot.n);
}

export const times=[distributionMs,splitMs];
export const names=["Function","Bring down n","Simplify"];

export function monomial({m,n}:Spot,variable:"x"|"y"="x"):Proof{
  if(!Number.isInteger(m)||!Number.isInteger(n)||m<1||n<2||m>16||n>17)
    throw new LayoutGap("power","Use a displayed pair of powers.");
  const held=variable==="x"?"y":"x";
  const base=part("base",variable),power=part("power",String(n));
  const fixed=part("fixed",exp(held,String(m)));
  const coefficient=part("coefficient",String(n));
  const lower=part("lower",String(n-1));
  const original=row(exp(base,power),fixed);
  const first=row(coefficient,exp(base,row(power,part("subtract","-1"))),fixed);
  const result=row(coefficient,exp(base,lower),fixed);
  const given=held+" to power "+m;
  return {id:`powers.${m}.${n}`+(variable==="x"?"":".dy"),attention:["power","lower","coefficient","subtract"],
    steps:[
      {name:names[0]!,notation:original,reading:`${variable} to power ${n} times ${given}.`,
        explain:`Take the partial derivative with respect to ${variable}. Hold ${held} fixed, so ${given} is a constant factor.`},
      {name:names[1]!,notation:first,reading:`${n} times ${variable} to power ${n} minus one, times ${given}.`,
        explain:`The original exponent ${n} gives the coefficient. Subtract one from the exponent of ${variable}.`},
      {name:names[2]!,notation:result,reading:`${n} times ${variable} to power ${n-1}, times ${given}.`,
        explain:`The new exponent is ${n-1}. The power of ${held} is still ${m}.`}
    ],
    // The coefficient uses a full-size optical glyph. Give it a distinct
    // birth at the power instead of pretending its outline matches a script.
    moves:[
      {ms:times[0]!,split:{coefficient:"power",subtract:"power"}},
      {ms:times[1]!,split:{lower:"power"},collect:{power:"lower",subtract:"lower"}}
    ]};
}
