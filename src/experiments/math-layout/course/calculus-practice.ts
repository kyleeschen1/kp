import { LayoutGap } from "../layout-values.ts";
import type { Notation } from "../cases.ts";
import { number } from "../night/dom.ts";
import { exp,row } from "./catalog.ts";
import type { Contrast } from "./prediction.ts";

// Each transfer varies an input to a particular rule. The primitive also
// gives an independent finite-difference check on every answer key.
export function derivativeCase(id:string,variant:number){
  const n=2+variant,k=String(n),x=.7+.2*variant;
  const model=(body:Notation,f:(x:number)=>number,slope:number,distractor:number,why:string,slip:string)=>
    ({x,body,f,slope,distractor,why,slip});
  switch(id){
    case "power":return model(exp("x",k),x=>x**n,n*x**(n-1),x**(n-1),
      `The exponent ${n} becomes a factor. Reduce the exponent on x by one.`,"The smaller power also needs the old exponent as a multiplier.");
    case "exponential":return model(exp("e",k+"x"),x=>Math.exp(n*x),n*Math.exp(n*x),Math.exp(n*x),
      "The exponent changes at rate "+k+". Multiply the exponential by that rate.","Check the rate of the exponent.");
    case "log":return model(row({fn:"ln"},"("+k+"x)"),x=>Math.log(n*x),1/x,1/(n*x),
      "The derivative of "+k+"x cancels the "+k+" in the denominator. This leaves 1/x.","Dividing by the argument is only the first part. Multiply by its derivative.");
    case "sine":return model(row({fn:"sin"},"x"),Math.sin,Math.cos(x),-Math.cos(x),
      "The derivative of sine is positive cosine.","The minus sign belongs to the derivative of cosine.");
    case "cosine":return model(row({fn:"cos"},"x"),Math.cos,-Math.sin(x),Math.sin(x),
      "The derivative of cosine is negative sine.","Look at the direction of change of cosine before π/2.");
    case "product":return model(row("x(x+"+k+")"),x=>x*(x+n),2*x+n,1,
      `Differentiate one factor at a time. Add (x + ${n}) and x.`,"Multiplying the two derivatives drops the unchanged factors.");
    case "chain":return model(row({fn:"sin"},"(",exp("x"),"+",k,")"),x=>Math.sin(x*x+n),
      2*x*Math.cos(x*x+n),Math.cos(x*x+n),"Keep the full argument in cosine. Multiply by the inner derivative 2x.","Cosine alone omits the inner derivative.");
    case "log-chain":return model(row({fn:"ln"},"(",exp("x"),"+",k,")"),x=>Math.log(x*x+n),
      2*x/(x*x+n),1/(x*x+n),"Divide the derivative 2x by the positive argument.","The numerator must include the argument’s derivative.");
    default:throw new LayoutGap("calculus","Choose a rule with a worked check.");
  }
}
export function calculusPractice(id:string,i:number){
  const d=derivativeCase(id,i);
  const item:Contrast={tests:"Calculus · Evaluate the derivative",question:`What is the slope at x = ${number(d.x)}? Use radians. Round to three decimals.`,
    correct:[number(d.slope,3),d.why],alternatives:[[number(d.distractor,3),d.slip]]};
  return {item,formula:row("f(x)=",d.body)};
}
