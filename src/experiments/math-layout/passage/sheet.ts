import {orders,patterns} from "../course/composition.ts";
import {part,row} from "../course/proof-tracks.ts";
import {number} from "../night/dom.ts";
import {evaluateRow,type TestInput} from "./definition.ts";
import {valueGraph} from "./value-graph.ts";
import {written} from "./written.ts";
import {functionCode,selectable} from "./listing.ts";
import {article,type ArticleSource,revision,squareReason} from "./source.ts";

type Input=TestInput|ArticleSource;
const source=(value:Input)=>typeof value==="number"?article(value):value;
export const editionId=(value:Input)=>revision(source(value));
const signed=(n:number)=>n<0?"("+n+")":String(n);
export function numeric(x:TestInput){
  const t=evaluateRow(x);
  return row("f(g(",part("input",String(t.x)),"))=",
    {base:part("base",signed(t.inner)),sup:part("power","2")},"+",part("add",signed(t.inner)),"=",part("result",String(t.result)));
}
export function checkText(value:Input){
  const s=source(value),x=s.input;
  const v=evaluateRow(x),r=orders.gf.at(x);
  const why=squareReason(s);
  return `<h2>Try it with ${number(x)}</h2>
    <p>Start on the inside. Adding one gives ${number(v.inner)}.${why?"</p>"+why+"<p>":` Squaring ${number(v.inner)} gives ${number(v.inner**2)}. `}Adding ${number(v.inner)} back gives <strong>${number(v.result)}</strong>.</p>
    <p>Reverse the order. Now <i>f</i> acts first, giving ${number(r.inner)}. Adding one gives <strong>${number(r.result)}</strong>. The order changes the answer.</p>`;
}
export function sheet(value:Input){
  const s=source(value),x=s.input;
  const {inner,result}=evaluateRow(x);
  return `<div class="trial-sheet" data-revision="${revision(s)}">
    <div class="numerical">${written(numeric(x),true)}</div>
    <div class="pair-graphs">${valueGraph("g",x)}${valueGraph("f",x)}</div>
    <p class="caption">Read input across and output up. The height ${number(inner)} on the first graph becomes the input ${number(inner)} on the second. The vertical scales differ.</p>
    <div class="runner"></div>
    <div class="trace">
      ${selectable(functionCode(x))}
      <div class="values">
        <span>Input <b>${number(x)}</b></span><span>After g <b>${number(inner)}</b></span>
        <span>Square <b>${number(inner**2)}</b></span><span>Return <b>${number(result)}</b></span>
      </div>
    </div>
    <p class="instruction"></p>
  </div>`;
}

export function sideBySide(x:Input,compare:boolean){
  const rules=patterns.map(n=>`<div>${written(n)}</div>`).join("");
  const proof=orders.fg.proof.steps.map(s=>`<div>${written(s.notation)}</div>`).join("");
  return `<div class="shared-rules">${rules}</div>
    ${compare?`<div class="paper-states">${proof}</div>`:""}
    ${squareReason(source(x))}
    <div class="editions${compare?" paired":""}">
      ${compare?`<section class="still" aria-label="On paper"><h3>On paper</h3>
        ${sheet(x)}</section>`:""}
      <section aria-label="Step through the calculation" class="close-up">
        <h3>Follow the values</h3>${sheet(x)}
      </section>
    </div>`;
}
