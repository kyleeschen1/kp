import {createKpScalarParameter} from "../../math/typed-semantic-math.ts";
import {cases,slotExpression,tex,type Notation} from "./cases.ts";
import {lesson,readFormula} from "./latex/meaning.ts";
import {importedStep} from "./latex/rewrite.ts";
import {LayoutGap} from "./layout-values.ts";
import {slotPlan} from "./slot-motion.ts";

// Build-time projection of the two checked endpoints only. The released
// slot has no value. Do not announce it as a third equation.
function mathRow(n:Notation):string {
  if (typeof n==="string") {
    if (!/^[a-z1()+=]+$/.test(n)) throw new LayoutGap("math","Unsupported token in fraction endpoint.");
    return [...n].map(c=>{
      const tag=/[a-z]/.test(c)?"mi":c==="1"?"mn":"mo";
      return `<${tag}>${c}</${tag}>`;
    }).join("");
  }
  if ("glyph" in n) return mathRow(n.glyph);
  if ("row" in n) return "<mrow>"+n.row.map(mathRow).join("")+"</mrow>";
  if ("numerator" in n)
    return "<mfrac><mrow>"+mathRow(n.numerator)+"</mrow><mrow>"+mathRow(n.denominator)+"</mrow></mfrac>";
  throw new LayoutGap("math","This control needs a fraction of two rows.");
}

function endpoint(n:Notation) {
  return {text:tex(n),math:'<math xmlns="http://www.w3.org/1998/Math/MathML">'+mathRow(n)+'</math>'};
}

export const revisedInput=String.raw`y=\frac{f(u+u)}{d+1}+z`;
export const revisedNames=new Map(lesson).set("f",{
  role:"factor",value:createKpScalarParameter({id:"lesson.f",name:"f"})
});
export function prepareFormula(example:"original"|"repeated"){
  const repeated=example==="repeated";
  const source=repeated?revisedInput:tex(cases[0]!.notation);
  const formula=readFormula(source,repeated?revisedNames:lesson);
  if(formula.kind!=="read") throw new LayoutGap("source."+formula.offset,formula.message);
  const result=importedStep(formula);
  if(result.kind!=="verified")throw new LayoutGap("source."+result.at.start,result.expected);
  const {step,descendants}=result;
  const plan=slotPlan(true,step,"KP-Mono");
  const original=endpoint(slotExpression(step.numerator)),expanded=endpoint(slotExpression(step.distributed));
  if(original.text!==source)throw new LayoutGap("source","This control requires exact source offsets.");
  const [factor,sum]=step.source.factors;
  const [left,right]=sum.terms.map(t=>t.name);
  const products=descendants.map(({id,span},i)=>{
    const track=plan.tracks.findIndex(t=>t.end?.occurrence===id);
    if(track<0)throw new LayoutGap(id,"Missing a destination for a verified descendant.");
    return {track,start:span.start,end:span.end,
      label:`Product ${i+1} · ${step.target.terms[i]!.factors.map(f=>f.name).join("")}`};
  });
  const label=`y equals ${factor.name} times the sum of ${left} and ${right}, divided by d plus one, plus z. Both products share ${factor.name}. Require d different from minus one.`;
  return {plan,original,expanded,label,products};
}
export type PreparedFormula=ReturnType<typeof prepareFormula>;
