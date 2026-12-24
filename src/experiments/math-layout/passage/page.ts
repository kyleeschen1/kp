import { orders, patterns } from "../course/composition.ts";
import { definition } from "./definition.ts";
import {type ArticleSource,original,links,revision,question,introduction} from "./source.ts";
import { written } from "./written.ts";
import { checkText,sheet } from "./sheet.ts";
import { comparisons } from "./comparisons.ts";
export {written};

export const anchors=["composition","twice","whole"] as const;

export function compositionPage(source:ArticleSource=original){
  const {input}=source,refs=links(source);
  const {proof}=orders.fg;
  const records=proof.steps.map((s,i)=>`<figure data-state="${i}" id="${anchors[i]}">
    <div class="statement">${written(s.notation)}</div>
  </figure>`);
  return `<article id="example" aria-labelledby="title" data-revision="${revision(source)}" data-source="${encodeURIComponent(JSON.stringify(source))}">
    <header>
      <p class="subject"><span>Algebra · Function composition</span><a href="#comparisons">Lab index</a></p>
      <h1 id="title">One input, two places</h1>
      <p class="intro">${introduction(source)}</p>
    </header>
    <div id="definitions" data-topic="The two rules">${patterns.map(n=>`<div class="statement">${written(n)}</div>`).join("")}</div>
    <p id="question">What happens when the input to <i>f</i> is itself the result of <i>g</i>?</p>
    <div id="argument">
      ${records[0]}
      <section data-move="0" id="replace" data-topic="One input in two places">
        <p class="cue"><span class="long"><span class="explain">Read the rule for <i>f</i> again. Each time you see <i>t</i>, put <span class="inline-math"><i>g</i>(<i>x</i>)</span> in its place. </span></span><strong><span class="long">The </span><span class="short">Use the </span><a class="condition-link" href="#accept-inner">same input</a> <span class="long">occurs </span>twice.</strong></p>
        <div class="travel"></div>
      </section>
      ${records[1]}
      <section data-move="1" id="square" data-topic="Which sum is squared?">
        <p class="cue"><span class="long">Now replace</span><span class="short">Replace</span> <a class="condition-link" href="#accept-x">both copies</a> with <span class="inline-math"><i>x</i> + 1</span>. <span class="long"><span class="explain">The parentheses matter. </span><strong>The square applies to the whole sum.</strong></span></p>
        <div class="travel"></div>
      </section>
      ${records[2]}
    </div>
    <section id="check" data-topic="Check the result">
      <div class="check-intro">${checkText(source)}</div>
      <div class="trial-controls"></div>
      <div class="edit"></div>
      ${sheet(source)}
      <p class="references"><a href="${refs.code.replaceAll("&","&amp;")}" id="trace-code">Step through the code</a></p>
    </section>
    ${definition(input)}
    <section id="practice" data-topic="Try another input">${question(source)}</section>
    <footer><a href="${refs.order.replaceAll("&","&amp;")}">Compare the two orders</a></footer>
    ${comparisons()}
  </article>`;
}
