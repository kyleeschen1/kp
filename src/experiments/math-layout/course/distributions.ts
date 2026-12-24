import { LayoutGap } from "../layout-values.ts";
import { shelfUrl } from "./catalog.ts";
import type { Reference } from "./reference.ts";

export type Distribution={
  id:string;name:string;kind:"mass"|"density";support:string;assume:string;
  mean:number;variance:number;allows:(x:number)=>boolean;value:(x:number)=>number;
  claim:string;trap:readonly [string,string];
};
const whole=(x:number)=>Number.isInteger(x)&&x>=0;
function poisson(x:number){
  let mass=Math.exp(-2);
  for(let i=1;i<=x&&mass>0;i++)mass*=2/i;
  return mass;
}
export const laws:readonly Distribution[]=[
  {id:"indicator",name:"Bernoulli",kind:"mass",support:"0 or 1",assume:"One trial with success probability ½.",
    mean:.5,variance:.25,allows:x=>x===0||x===1,value:()=>.5,
    claim:"A single indicator records whether the event happened.",
    trap:["A half-success is an outcome here.","One half is an average over trials. A single indicator can only be zero or one."]},
  {id:"binomial",name:"Binomial",kind:"mass",support:"Integers from 0 to 6",assume:"Six independent trials with success probability ½ each.",
    mean:3,variance:1.5,allows:x=>whole(x)&&x<=6,value:x=>[1,6,15,20,15,6,1][x]!/64,
    claim:"Fix the number of trials and count successes. The count cannot exceed six.",
    trap:["Keeping the same chance at each trial is enough.","Six identical copies of one coin toss each have the same chance. They give only 0 or 6 successes and violate independence."]},
  {id:"geometric",name:"Geometric",kind:"mass",support:"Positive integers",assume:"Independent trials with a fixed chance ½. Count the successful trial.",
    mean:2,variance:2,allows:x=>whole(x)&&x>=1,value:x=>.5**x,
    claim:"Wait for the first success. This convention counts trials starting from 1.",
    trap:["All geometric counts start at zero.","Counting failures before success starts at 0. Counting trials through the first success starts at 1."]},
  {id:"poisson",name:"Poisson",kind:"mass",support:"Nonnegative integers",assume:"Count events in one unit of a homogeneous Poisson process of rate 2.",
    mean:2,variance:2,allows:whole,value:poisson,
    claim:"A fixed time window can contain zero events. There is no upper bound on the count.",
    trap:["If two events are expected, counts above two are impossible.","The mean sets the expected count. Even three events have positive probability."]},
  {id:"uniform",name:"Uniform",kind:"density",support:"0 through 6",assume:"Constant density on the interval [0, 6].",
    mean:3,variance:3,allows:x=>x>=0&&x<=6,value:()=>1/6,
    claim:"Two subintervals of the same length within the range have equal probabilities.",
    trap:["Each point has probability 1/6.","The density is 1/6. A unit interval has probability 1/6, while a single point has probability zero."]},
  {id:"exponential",name:"Exponential",kind:"density",support:"Nonnegative real numbers",assume:"Wait for the first event in a homogeneous Poisson process with rate ½.",
    mean:2,variance:4,allows:x=>x>=0,value:x=>.5*Math.exp(-x/2),
    claim:"A waiting time can be fractional even when the count of events is an integer.",
    trap:["The mean wait is the rate.","A rate of half an event per time unit gives a mean wait of two time units."]},
  {id:"normal",name:"Normal",kind:"density",support:"All real numbers",assume:"Normal population with mean 3 and standard deviation 2.",
    mean:3,variance:4,allows:()=>true,value:x=>Math.exp(-.5*((x-3)/2)**2)/(2*Math.sqrt(2*Math.PI)),
    claim:"Under a normal population model, subtracting its mean and dividing by its standard deviation produces a standard normal variable.",
    trap:["Standardizing any variable makes it normal.","Standardize a Bernoulli indicator. It still only takes two values."]},
  {id:"fixed",name:"Constant",kind:"mass",support:"Only 3",assume:"Every trial returns 3.",
    mean:3,variance:0,allows:x=>x===3,value:()=>1,
    claim:"A constant has no variation. Its standard deviation is zero.",
    trap:["A constant always has a standard score of zero.","The difference from the mean is zero, but dividing by zero is undefined."]}
];

export function standardScore(x:number,mean:number,sd:number){
  if(![x,mean,sd].every(Number.isFinite)||sd<=0)throw new LayoutGap("score","Use a finite value, finite mean and positive finite standard deviation.");
  const z=(x-mean)/sd;
  if(!Number.isFinite(z))throw new LayoutGap("score","Choose a difference representable at this scale.");
  return z;
}
export function observation(id:string,x:number){
  const law=laws.find(m=>m.id===id);
  if(!law||!Number.isFinite(x))throw new LayoutGap("observation","Choose a model and a finite value.");
  if(!law.allows(x))return {kind:"outside",law,x} as const;
  const value=law.value(x);
  if(!law.variance)return {kind:"constant",law,x,value} as const;
  const sd=Math.sqrt(law.variance);
  const z=standardScore(x,law.mean,sd);
  return {kind:"scored",law,x,z,value,sd} as const;
}
export const distributions:Reference={id:"distributions",columns:["Support","Mean","Variance","Model"],
  rows:laws.map(l=>({id:l.id,name:l.name,cells:[l.support,String(l.mean),String(l.variance),l.assume],
    claim:l.claim,trap:l.trap,recall:{column:0,prompt:"What values are in the support of this model?"},
    link:["Read the standard score",shelfUrl("probability.standard")]}))};
