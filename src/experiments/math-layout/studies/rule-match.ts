import type {Notation} from "../cases.ts";
import {rules} from "../course/calculus-table.ts";
import {integralSteps} from "../course/integral-steps.ts";
import {fraction,part,row,type Proof,type ProofStep} from "../course/proof-tracks.ts";
import {denominator,numerators,separate,type Split} from "../night/substitution.ts";
import {distributionMs,splitMs} from "../lesson-time.ts";
import {LayoutGap} from "../layout-values.ts";

export const baseRule=rules.find(r=>r.id==="log-chain")!;
export const q=denominator;
const Q=part("q","q"),log=row(part("log",{fn:"ln"}),Q),rate=part("rate","q′");
const plus=part("join","+");
const residual=part("residual","R");
const scale=part("unit","1");
const logarithmic=(numerator:Notation)=>fraction("bar",numerator,Q);
const quotient=logarithmic(rate);
const step=(name:string,notation:Notation,reading:string,explain:string):ProofStep=>({name,notation,reading,explain});
const replace=(during:string)=>({kind:"replace-frame",during} as const);
export const keyFormula=row("q=",{base:"x",sup:"2"},"+2x+5");
export const remainderFormula=row("R=",{numerator:"1",denominator:"2"},{fn:"arctan"},{parentheses:{numerator:"x+1",denominator:"2"}});
export const readings=["integral","derivative"] as const;
export type Direction=typeof readings[number];
export type Intercept=2|3;

const numerator=(b:Intercept)=>row(part("linear","2x+"),part("constant",String(b)));
const integral=(body:Notation)=>row(part("integral",{operator:"int"}),body,part("dx",row({space:"thin"},"dx")));
const exact:Proof={
  id:"integral.exact",attention:["constant","rate","log"],
  steps:[
    step("Start",integral(logarithmic(numerator(2))),"Integral of (2x + 2) over q.",
      "Compare the numerator with the rate of the denominator. Both are 2x + 2."),
    step("Match",integral(quotient),"Integral of q prime over q.",
      "Set u = q(x). The full numerator times dx becomes du. There is no remainder to integrate."),
    step("Log",row(log,part("constantOfIntegration","+C")),"Natural logarithm of q plus a constant.",
      "The integral of 1/u is ln |u| plus a constant. Since q = (x + 1)² + 4 is positive, ln q works on the entire real line.")
  ],
  moves:[
    {ms:splitMs,collect:{linear:"rate",constant:"rate"},split:{rate:"linear"},
      readable:replace("Read the whole numerator as the rate of q.")},
    {ms:distributionMs,collect:{integral:"log",bar:"log",rate:"q",dx:"constantOfIntegration"},
      split:{log:"integral",constantOfIntegration:"dx"},readable:replace("Keep q as the argument of the logarithm.")}
  ]
};
function differentiate(b:Intercept):Proof{
  const extra=b===3;
  const fn=extra?row(log,plus,residual):log;
  const second=fraction("second",scale,part("again","q"));
  const derivative=extra?row(quotient,plus,second):quotient;
  const start=row(fraction("operator",part("d","d"),part("dx","dx")),part("open","("),fn,part("close",")"));
  return {
    id:"differentiate."+b,attention:["constant","unit","residual","rate"],
    steps:[
      step("Start",start,"Derivative of the logarithm of q"+(extra?" plus R.":"."),
        "Use the chain rule on ln q. The outer derivative is the reciprocal of q. The inner derivative multiplies it."),
      step("Rates",derivative,extra?"q prime over q plus one over q.":"q prime over q.",
        extra?"For R the inner rate is 1/2. Together with the outside 1/2 this gives 1 divided by 4 + (x + 1)², which is 1/q.":
          "The two factors give q′/q. A separate additive constant would have derivative zero."),
      step("Numerator",logarithmic(numerator(b)),"The numerator is 2x + "+b+" and the denominator is q.",
        extra?"The denominators agree. Add 1 to the constant 2 in q′ to get the 3 in the numerator.":
          "Substitute 2x + 2 for q′. The constant 2 is the slope of the linear term 2x.")
    ],
    moves:[
      {ms:distributionMs,collect:{operator:"bar",d:"rate",dx:"q",open:"rate",close:extra?"again":"q",log:"bar",
        ...extra?{residual:"unit"}:{}},split:{rate:"q",bar:"log",...extra?{second:"residual",unit:"residual",again:"residual"}:{}},
        readable:replace(extra?"Differentiate both terms. Each denominator is q.":"Apply the chain rule to the logarithm.")},
      {ms:splitMs,collect:{rate:"linear",...extra?{second:"bar",unit:"constant",again:"q",join:"constant"}:{}},
        split:{linear:"rate",constant:extra?"unit":"rate"},
        readable:replace(extra?"Combine the numerators over q.":"Expand q prime to recover the numerator.")}
    ]
  };
}

export type Match={direction:Direction;b:Intercept;key:string;split:Split;proof:Proof;
  input:Notation;output:Notation;steps:readonly string[]};
export function match(direction:string,b:number):Match{
  if(direction!=="integral"&&direction!=="derivative")throw new LayoutGap("direction","Choose integral or derivative.");
  if(b!==2&&b!==3)throw new LayoutGap("b","Use 2 or 3 for this comparison.");
  const source=numerators.find(n=>n.m===2&&n.b===b);
  if(!source)throw new LayoutGap("numerator","Use a verified numerator.");
  const split=separate(source);
  const extra=split.r!==0;
  if(split.a!==1||split.r!==b-2)throw new LayoutGap("match","Recheck the derivative and the remainder.");
  const proof=direction==="integral"?(extra?integralSteps:exact):differentiate(b);
  const primitive=extra?row(log,plus,residual):log;
  const integrand=logarithmic(numerator(b));
  const steps=direction==="integral"?
    ["Recognize q′",...extra?["Split the integral"]:[],"Integrate q′/q",...extra?["Complete the square","Integrate 1/q"]:[]]:
    ["Differentiate ln q",...extra?["Differentiate R","Combine fractions"]:[],"Substitute q′"];
  return {direction,b,key:direction+"."+b,split,proof,input:direction==="integral"?integrand:primitive,
    output:direction==="integral"?row(primitive,part("constantOfIntegration","+C")):integrand,steps};
}
export function difference(pin:Match,current:Match){
  const keep=pin.steps.filter(s=>current.steps.includes(s));
  const added=current.steps.filter(s=>!keep.includes(s));
  const removed=pin.steps.filter(s=>!keep.includes(s));
  const {r,numerator}=current.split;
  const reason=pin.b===current.b?"The numerator stays the same.":
    "The constant changes from "+pin.b+" to "+current.b+".";
  const detail=pin.direction===current.direction?"":current.direction==="integral"?
    "Read backward from the rate to the family of primitives. ":"Read forward from a primitive to its derivative. ";
  const claim=detail+reason+" "+numerator+(r?" = q′ + 1. The extra 1/q needs its own term R.":" = q′. There is no 1/q left over.");
  return {keep,added,removed,claim};
}
