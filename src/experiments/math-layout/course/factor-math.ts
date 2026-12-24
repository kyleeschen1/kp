import { compileExpression } from "../../../math/expression.ts";
import { readNotation } from "../latex/notation.ts";
import { sourceText } from "../latex/projection.ts";
import { LayoutGap } from "../layout-values.ts";
import { distributionMs,splitMs } from "../lesson-time.ts";
import { fraction,part,row,type Proof } from "./proof-tracks.ts";

export type FactorCase="shared"|"missing";
const names={left:"factor.first",right:"factor.second",below:"divisor"};
const first=part(names.left,"x"),second=part(names.right,"x"),below=part(names.below,"x");
const A=part("first","a"),B=part("second","b"),plus=part("add","+");
const sum=row(A,plus,B),group=row(part("open","("),sum,part("close",")"));
const fractionOf=(n:typeof first)=>fraction("bar",n,below);
const factored=fractionOf(row(first,group));

function collection():Proof{
  return {id:"factor.shared",attention:[names.left,names.right,names.below,"unit"],
    steps:[
      {name:"Start",notation:fractionOf(row(first,A,plus,second,B)),reading:"The sum xa plus xb divided by x.",
        explain:"Both terms upstairs contain x. Look for two separate occurrences before collecting them. The original fraction already excludes x = 0."},
      {name:"Factor",notation:factored,reading:"Factor x out of both terms.",
        explain:"Each x contributes to this single factor. Distribute it again to recover xa and xb."},
      {name:"Separate",notation:row(fractionOf(first),group),reading:"The ratio x over x times the sum.",
        explain:"A product divided by x can be written with the divisor under one factor. The other factor is the whole sum."},
      {name:"Cancel",notation:row(part("unit","1"),group),reading:"One times a plus b, for nonzero x.",
        explain:"The quotient x divided by itself is 1 whenever x is nonzero. At x = 0 there would be no quotient."},
      {name:"Finish",notation:sum,reading:"a plus b on the original domain.",
        explain:"Multiplying by 1 leaves the sum unchanged. Keep the excluded value with this answer even after its symbol disappears."}
    ],moves:[
      {ms:distributionMs,backward:true,distribution:{grouping:["open","close"]},copy:{[names.right]:names.left},collect:{open:"first",close:"second"}},
      {ms:splitMs,release:{rule:"bar",carry:["open","first","add","second","close"]}},
      {ms:splitMs,collect:{[names.left]:"unit",[names.below]:"unit",bar:"unit"},split:{unit:"bar"}},
      {ms:splitMs,collect:{unit:"first",open:"first",close:"second"}}
    ]};
}

export function factorStudy(example:FactorCase,x:number){
  if(!Number.isInteger(x)||Math.abs(x)>5)throw new LayoutGap("factor","Choose an integer from −5 to 5.");
  const input=example==="shared"?String.raw`\frac{xa+xb}{x}`:String.raw`\frac{xa+b}{x}`;
  const reading=readNotation(input);
  if(reading.kind!=="read"||reading.resolution.kind!=="resolved"||reading.value.kind!=="scalar-expression"||
      reading.written.kind!=="fraction")throw new LayoutGap("factor","Use a resolved scalar quotient.");
  const {numerator,denominator}=reading.written;
  if(numerator.kind!=="pair"||numerator.op!=="+"||denominator.kind!=="name")
    throw new LayoutGap("factor","Choose a two-term numerator and one named divisor.");
  const origins=[numerator.left,numerator.right].flatMap((term,i)=>
    term.kind==="pair"&&term.op==="adjacent"&&term.left.kind==="name"&&term.left.name===denominator.name?
      [{id:i===0?names.left:names.right,span:term.left,term:sourceText(input,term)}]:[]);
  const notation=fractionOf(row(first,A,plus,...(origins.length===2?[second]:[]),B));
  const values={a:2,b:3,x},proposed=values.a+values.b;
  const base={input,notation,origins,values,proposed,divisor:denominator};
  if(x===0)return {...base,kind:"undefined",reason:"The original denominator would be zero. Choose a nonzero x before canceling."} as const;
  const evaluate=compileExpression(reading.value.expression);
  const actual=evaluate(values);
  if(origins.length!==2)return {...base,kind:"missing",actual,
    witness:{...values,x:2,actual:evaluate({...values,x:2})},
    reason:"Only the first term has a factor of x. Dividing the whole sum gives a + b/x. The second term still needs its divisor."} as const;
  return {...base,kind:"play",actual,proof:collection(),history:{
    [names.left]:origins,unit:[...origins,{id:names.below,span:denominator,term:"divisor"}]
  }} as const;
}
