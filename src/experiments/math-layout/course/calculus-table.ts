import type { Notation } from "../cases.ts";
import { exp,frac,part,row,shelfUrl } from "./catalog.ts";
import type { Reference,ReferenceRow } from "./reference.ts";

type Rule=Pick<ReferenceRow,"id"|"name"|"claim"|"trap"|"link">&{
  pair:readonly [primitive:Notation,derivative:Notation];condition:string;prompt:string;
};
const focus=(n:Notation)=>part("target",n);
const argument=focus("g(x)");
const derivative=(name:string)=>exp(name,"′");
const trig=(name:"sin"|"cos")=>row({fn:name},"x");

export const rules:readonly Rule[]=[
  {id:"power",name:"Power",pair:[exp("x",focus("n")),row(focus("n"),exp("x","n-1"))],
    condition:"Constant n on x > 0.",prompt:"Which coefficient comes from the exponent?",
    claim:"Bring the exponent down as a factor and decrease the exponent by one.",
    trap:["Use the same rule for x raised to x.","At x = 2 that shortcut gives 4. The varying exponent also contributes 4 ln 2."]},
  {id:"exponential",name:"Exponential",pair:[exp("e",focus("x")),exp("e",focus("x"))],
    condition:"Base e, input x.",prompt:"Which exponent is unchanged?",
    claim:"Differentiating eˣ returns eˣ. The inner derivative in this example is 1.",
    trap:["Differentiating e³ˣ leaves it unchanged.","The derivative of 3x is 3. Multiply the exponential by that factor."]},
  {id:"log",name:"Logarithm",pair:[row({fn:"ln"},focus("x")),frac("1",focus("x"))],
    condition:"Positive real x.",prompt:"What becomes the divisor?",
    claim:"When the integrand is 1/x the reverse power formula would divide by zero. Use the logarithm instead. On a negative interval use ln |x|.",
    trap:["An integral of 1/x can cross zero without a domain check.","Neither real branch supplies a primitive across zero. The ordinary improper integral diverges on each side."]},
  {id:"sine",name:"Sine",pair:[focus(trig("sin")),focus(trig("cos"))],condition:"Angles in radians.",
    prompt:"Which function is the slope of sine?",
    claim:"Sine starts by rising at unit rate. Its derivative at zero is 1.",
    trap:["The derivative of sin x is −cos x.","At zero this would give −1, with the wrong sign for the slope."],
    link:["Follow the cycle","night.html?view=cycle"]},
  {id:"cosine",name:"Cosine",pair:[trig("cos"),row(focus("-"),trig("sin"))],condition:"Angles in radians.",
    prompt:"Which sign is needed before sine?",
    claim:"Cosine is decreasing at π/2. Its derivative there is −1.",
    trap:["The derivative of cos x is sin x.","At π/2 this predicts an increasing function. Carry the minus sign through the next step."]},
  {id:"product",name:"Product",pair:[row("u",focus("v")),row(derivative("u"),focus("v"),"+u",derivative("v"))],
    condition:"Both functions differentiable.",prompt:"Which factor stays unchanged in the first term?",
    claim:"Let each factor vary in turn. In each term the other factor keeps its current value.",
    trap:["The derivative of uv is the product of the two derivatives.","Take u = v = x. The shortcut gives 1, while the derivative of x² is 2x."]},
  {id:"chain",name:"Composition",
    pair:[row("f(",argument,")"),row(derivative("f"),"(",argument,")",derivative("g"),"(x)")],
    condition:"g differentiable at x and f at g(x).",prompt:"What belongs inside the outer derivative?",
    claim:"Keep the full inner expression inside the outer derivative. Multiply by the derivative of that inner expression.",
    trap:["The derivative of sin(x² + 1) is cos(x² + 1).","This leaves out 2x. The true derivative at zero vanishes, while cos(1) does not."],
    link:["Open both readings of the chain rule",shelfUrl("calculus.chain")]},
  {id:"log-chain",name:"Log of a function",
    pair:[row({fn:"ln"},{fenced:focus("q"),left:"|",right:"|"}),frac(derivative("q"),focus("q"))],
    condition:"Differentiable q, nonzero on the interval.",prompt:"Which function belongs below its derivative?",
    claim:"The logarithm of the absolute value has derivative q′/q wherever q is differentiable and nonzero.",
    trap:["Any linear numerator over a quadratic gives just a logarithm.","With q = x² + 2x + 5, the numerator 2x + 3 is q′ + 1. Integrate the remaining 1/q separately."],
    link:["Watch the remaining one","?view=integral&at=315"]}
];
export function calculusTable(reverse=false):Reference{
  return {id:"rules",columns:reverse?["Integrand","One primitive","Conditions"]:["Function","Derivative","Conditions"],
    rows:rules.map(({pair,condition,prompt,...rule})=>({...rule,
      cells:[{math:pair[reverse?1:0]},{math:pair[reverse?0:1]},condition],
      recall:{column:reverse?0:1,role:"target",prompt}}))};
}
