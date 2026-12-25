import {orders} from "../course/composition.ts";
import {LayoutGap} from "../layout-values.ts";
import {number} from "../night/dom.ts";

export const inputs=[-4,-3,-2,-1,0,1,2,3,4,5] as const;
export const initialInput=2;
export type TestInput=typeof inputs[number];
export function isInput(x:number):x is TestInput{return inputs.some(v=>v===x);}

export function evaluateRow(x:TestInput){
  const {inner,outer,result}=orders.fg.at(x);
  if(!isInput(x)||outer!==result||!Number.isFinite(result))
    throw new LayoutGap("check","Use a whole number from −4 to 5 for this table.");
  // The restricted rule is a different function. Its undefined outputs
  // cannot leak into the original expression or be plotted as zeros.
  const restricted=inner>=0?{kind:"value" as const,value:result}:
    {kind:"outside" as const,failure:"outer-input" as const,received:inner};
  return {x,inner,result,restricted};
}
export function comparison(x:TestInput){
  const chosen=evaluateRow(x);
  const other=evaluateRow(chosen.restricted.kind==="value"?-2:2);
  return [chosen,other] as const;
}
export function buildSteps(row:ReturnType<typeof evaluateRow>){
  const {x,inner,result,restricted}=row;
  const n=number(inner);
  return [
    "Start with "+number(x)+". It is a real number, so g accepts it.",
    "Adding one gives "+n+". This is the input to f.",
    "Use "+n+" twice. Its square is "+number(inner**2)+". Adding "+n+" gives "+number(result)+".",
    restricted.kind==="outside"?"Stop at the input to the restricted f. "+n+" is negative.":
      "The restricted f accepts "+n+" because it is nonnegative. Its output is "+number(result)+"."
  ];
}
export function definition(x:TestInput){
  const rows=comparison(x);
  const allowed=rows.find(r=>r.restricted.kind==="value")!,blocked=rows.find(r=>r.restricted.kind==="outside")!;
  return `<section id="conditions" data-topic="When the composition exists" aria-labelledby="when">
    <h2 id="when">When can you put one function inside another?</h2>
    <p><dfn>Composition</dfn> sends <i>x</i> to <i>f</i>(<i>g</i>(<i>x</i>)).
      <span id="accept-x" tabindex="-1"><i>g</i> must accept <i>x</i>.</span>
      <span id="accept-inner" tabindex="-1"><i>f</i> must accept the value that <i>g</i> returns.</span>
      Here both functions accept every real number.</p>
    <p>Change just one condition. In the last column, suppose <i>f</i> accepts only nonnegative inputs.</p>
    <div class="comparison-table"><table>
      <caption>Two inputs under the original and restricted rules</caption>
      <thead><tr><th scope="col"><i>x</i></th><th scope="col"><i>g</i>(<i>x</i>)</th>
        <th scope="col">Original <i>f</i>(<i>g</i>(<i>x</i>))</th><th scope="col">Restricted <i>f</i>(<i>g</i>(<i>x</i>))</th></tr></thead>
      <tbody>${rows.map(r=>`<tr data-input="${r.x}"><th scope="row">${number(r.x)}</th>
        <td>${number(r.inner)}</td><td>${number(r.result)}</td>
        <td data-domain="${r.restricted.kind}">${r.restricted.kind==="outside"?"Undefined":number(r.restricted.value)}</td></tr>`).join("")}</tbody>
    </table></div>
    <p id="condition-check">At ${number(allowed.x)}, the value ${number(allowed.inner)} can still go into <i>f</i>.
      At ${number(blocked.x)}, <i>g</i> returns ${number(blocked.inner)}. That is where the restricted chain stops.</p>
    <div class="construct"></div>
    <p class="references"><a href="#replace">Back to the two uses</a> · <a href="#square">Back to the square</a></p>
  </section>`;
}
