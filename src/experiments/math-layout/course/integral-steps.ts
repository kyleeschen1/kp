import { denominator, numerators, separate } from "../night/substitution.ts";
import type { Notation as N } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { distributionMs, splitMs } from "../lesson-time.ts";
import { row, part, fraction, type Proof } from "./proof-motion.ts";

const example=separate(numerators[2]);
if(example.a!==1 || example.r!==1 || example.input.m!==2 || example.input.b!==3)
  throw new LayoutGap("extra","This explanation requires the derivative plus a positive unit.");

export const q=denominator;
const sign=(id:string)=>part(id,{operator:"int"});
const dx=(id:string)=>part(id,row({space:"thin"},"dx"));
const integrate=(id:string,n:N,d:N)=>row(sign(id+".int"),fraction(id+".bar",n,d),dx(id+".dx"));
const head=part("linear","2x"), plus=part("plus","+"), constant=part("constant","3");
const match=row(head,plus,part("two","2"));
const unit=part("unit",String(example.r)), join=part("join","+"), base=part("q","q");
const first=(n:N)=>integrate("first",n,base);
const second=(d:N)=>integrate("second",unit,d);
const extra=second(part("copy.q","q"));
const log=row(part("log",{fn:"ln"}),base);
const shifted=part("shift","x+1");
const square=part("square",row({base:{parentheses:shifted},sup:"2"},"+4"));
const result=row(log,join,fraction("scale",unit,part("two.scale","2")),part("inverse",{fn:"arctan"}),
  part("argument",{parentheses:fraction("ratio",shifted,part("two.input","2"))}),part("Cplus","+"),part("C","C"));

export const integralSteps:Proof={
  id:"explain.extra-one",
  attention:["constant","unit","second.int","second.dx","second.bar","copy.q","square","shift",
    "scale","two.scale","inverse","argument","ratio","two.input"],
  steps:[
    {name:"Start",notation:first(row(head,plus,constant)),
      reading:"Integral of (2x + 3) divided by q.",
      explain:"The denominator q is x² + 2x + 5. Its derivative is 2x + 2. Compare the constant in the derivative with the 3 upstairs."},
    {name:"Match",notation:first(row(match,join,unit)),
      reading:"Write 3 as 2 plus 1.",
      explain:"The numerator now reads 2x + 2 + 1. Only the last 1 has no partner in the derivative."},
    {name:"Split",notation:row(first(match),join,extra),
      reading:"Integrate the two parts over the same denominator.",
      explain:"Linearity lets us separate the sum. The denominator stays with both pieces. Only the first fraction has q′ upstairs."},
    {name:"Log",notation:row(log,join,extra),
      reading:"Log of q, plus the integral of 1 over q.",
      explain:"With u = q(x), the first integral is the integral of 1/u. Here q is always positive, so ln q works everywhere. We will add one constant at the end."},
    {name:"Square",notation:row(log,join,second(square)),
      reading:"Write q as (x + 1) squared plus 4.",
      explain:"The middle term 2x gives the shift 1. Use one unit of the 5 to form a square. The remaining 4 is 2²."},
    {name:"Finish",notation:result,
      reading:"Log of q plus half the arctangent of (x + 1)/2, plus C.",
      explain:"Let u = (x + 1)/2. Then dx = 2 du and q = 4(1 + u²). The 2 over 4 leaves one half. Differentiating the arctangent term gives exactly 1/q."}
  ],
  moves:[
    {ms:splitMs,collect:{constant:"two"},split:{two:"constant",join:"constant",unit:"constant"},
      readable:{kind:"replace-frame",during:"Make room for the matching 2 and the extra 1."}},
    {ms:splitMs,openAround:"unit",lowerAfterReflow:"join",copy:{"second.int":"first.int","second.bar":"first.bar","second.dx":"first.dx","copy.q":"q"},
      readable:{kind:"receive-copy",during:"Follow + 1 out of the numerator. The new integral receives the same denominator q."}},
    {ms:distributionMs,collect:{"first.int":"log","first.bar":"log","first.dx":"log",linear:"q",plus:"q",two:"q"},
      split:{log:"first.int"},readable:{kind:"replace-frame",during:"Move q into the logarithm. The extra integral stays intact."}},
    {ms:distributionMs,collect:{"copy.q":"square"},split:{square:"copy.q",shift:"copy.q"},
      readable:{kind:"replace-frame",during:"Open the denominator of the second integral to show the completed square."}},
    {ms:distributionMs,collect:{"second.int":"inverse","second.bar":"scale","second.dx":"C",square:"argument"},
      split:{scale:"second.bar","two.scale":"square",inverse:"second.int",argument:"square",ratio:"square",
        "two.input":"square",Cplus:"second.dx",C:"second.dx"},
      readable:{kind:"replace-frame",during:"The 1 becomes the numerator of one half. Keep x + 1 together as it rises into the arctangent input."}}
  ]
};

export const smallFrames:Proof={...integralSteps,moves:integralSteps.moves.map(({readable,...move})=>move)};
