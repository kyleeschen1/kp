import { orders, patterns } from "../course/composition.ts";
import type { Notation } from "../cases.ts";
import { mathML } from "../face/reading.ts";
import { typeset } from "../face/typeset.ts";
import { face } from "../face/math-face.ts";
import { outline } from "../face/outlines.ts";
import { LayoutGap } from "../layout-values.ts";
import { definition,initialInput } from "./definition.ts";

// Use the same natural widths as the moving ink. Reserve one reading in the
// document for assistive technology, including when enhancement never starts.
export function written(n:Notation){
  const box=typeset(n);
  const h=box.rise+box.depth;
  const paths=box.marks.map(m=>{
    if(m.kind!=="glyph"||m.assembly)throw new LayoutGap(m.id,"The composition needs a simple, complete outline.");
    const s=m.size/face.units;
    return `<path transform="translate(${m.x} ${m.y}) scale(${s} ${-s})" d="${outline(m.glyph.id,m.id)}"/>`;
  });
  return `<svg aria-hidden="true" width="${box.width}em" height="${h}em" viewBox="0 ${-box.rise} ${box.width} ${h}" fill="currentColor">${paths.join("")}</svg>
    <span class="native-reading">${mathML(n)}</span>`;
}

export const anchors=["composition","twice","whole"] as const;

export function compositionPage(){
  const {proof,at}=orders.fg;
  const v=at(initialInput);
  if(v.outer!==v.result)throw new LayoutGap("check","The two evaluations disagree.");
  const records=proof.steps.map((s,i)=>`<figure data-state="${i}" id="${anchors[i]}">
    <div class="statement">${written(s.notation)}</div>
  </figure>`);
  return `<article id="example" aria-labelledby="title">
    <header>
      <p class="subject">Algebra · Function composition</p>
      <h1 id="title">One input, two places</h1>
      <p>Give <i>f</i> a number. It squares that number, then adds the original number back. The rule for <i>g</i> is simpler. It adds one.</p>
    </header>
    <div id="definitions" data-topic="The two rules">${patterns.map(n=>`<div class="statement">${written(n)}</div>`).join("")}</div>
    <p id="question">What happens when the input to <i>f</i> is itself the result of <i>g</i>?</p>
    <div id="argument">
      ${records[0]}
      <section data-move="0" id="replace" data-topic="One input in two places">
        <p class="cue"><span class="explain">Read the rule for <i>f</i> again. Each time you see <i>t</i>, put <i>g</i>(<i>x</i>) in its place. </span><strong>The <a class="condition-link" href="#accept-inner">same input</a> occurs twice.</strong></p>
        <div class="travel"></div>
      </section>
      ${records[1]}
      <section data-move="1" id="square" data-topic="Which sum is squared?">
        <p class="cue">Now replace <a class="condition-link" href="#accept-x">both copies</a> with <i>x</i> + 1. <span class="explain">The parentheses matter. </span><strong>The square applies to the whole sum.</strong></p>
        <div class="travel"></div>
      </section>
      ${records[2]}
    </div>
    <section id="check" data-topic="Check the result">
      <h2>Try it with ${v.x}</h2>
      <p>Start on the inside. Adding one gives ${v.inner}. Squaring ${v.inner} gives ${v.inner**2}, and adding ${v.inner} back gives <strong>${v.result}</strong>.</p>
      <p>Reverse the order. Now <i>f</i> acts first, giving ${orders.gf.at(v.x).inner}. Adding one gives <strong>${orders.gf.at(v.x).result}</strong>. The order changes the answer.</p>
    </section>
    ${definition(initialInput)}
    <footer><a href="course.html?view=substitute&amp;order=gf&amp;x=2">Compare the two orders</a></footer>
  </article>`;
}
