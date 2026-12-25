import {equationSvg,written} from "../passage/written.ts";
import {lookup} from "../face/math-face.ts";
import {LayoutGap} from "../layout-values.ts";
import {action,complexTurn,coordinates,passages,quarter,turn} from "./model.ts";

const prompts={
  question:"Why does multiplying by <i>i</i> turn a point through 90°?",
  start:"A point (<i>x</i>, <i>y</i>) represents the number <i>z</i> = <i>x</i> + <i>iy</i>. Start at (1, 0), where <i>z</i> = 1.",
  column:"To rotate by θ, multiply by the matrix above. The 1 keeps the first column and the 0 drops the second. The new coordinates are cos θ and sin θ.",
  turn:"Turn counterclockwise. Watch <i>x</i> shrink as <i>y</i> grows.",
  compare:"At 90° the point is (0, 1). On the complex plane that’s <i>i</i>."
};
function passage(id:keyof typeof prompts){
  const p=passages.find(item=>item.id===id)!;
  return `<section id="${id}" data-kind="${p.kind}"><p>${prompts[id]}</p></section>`;
}

export function rotationPage(){
  const initial=coordinates(turn(0));
  // Only substitute outlines when every digit keeps its KP advance.
  const digits="0123456789";
  if(new Set([...digits].map(d=>lookup(d,"angle").width)).size!==1)
    throw new LayoutGap("angle","The live matrix needs tabular figures.");
  return `<h1>A quarter turn</h1>
  ${passage("question")}
  <div id="lesson">
    <figure id="stage" data-focus="point">
      <div class="views">
        <div class="plot">
          <svg id="circle" role="img" aria-label="Unit circle with the point at (1, 0)" viewBox="-120 -120 240 240">
            <path class="axis" d="M-115 0H115 M0 -115V115"/>
            <circle r="94" class="rim"/>
            <path id="guides" d="M94 0V0H0"/>
            <path id="arc" d="M94 0"/>
            <path id="radius" d="M0 0L94 0"/>
            <circle id="point" r="4.5" cx="94" cy="0"/>
          </svg>
          <i class="north">i</i><span class="east">1</span>
        </div>
        <table aria-label="The same point in two forms">
          <tbody>
            <tr><th scope="row"><label for="angle">θ</label></th><td id="degrees">${initial.degrees}</td></tr>
            <tr><th scope="row"><i>x</i></th><td id="x">${initial.x}</td></tr>
            <tr><th scope="row"><i>y</i></th><td id="y">${initial.y}</td></tr>
            <tr><th scope="row"><i>z</i></th><td id="z">${initial.z}</td></tr>
          </tbody>
        </table>
      </div>
      <figcaption class="formula">
        <span id="symbols">${written(action("symbols"),true)}</span>
        <span id="numbers" role="img" hidden>${equationSvg(action("numbers"),true)}</span>
      </figcaption>
      <template id="digits">${equationSvg(digits)}</template>
      <div class="control" hidden>
        <button type="button" id="form" aria-controls="symbols numbers">Numbers</button>
        <input id="angle" type="range" aria-label="Angle in degrees" min="0" max="90" step="0.1" value="0">
        <a id="moment" aria-label="Link to this angle" href="?angle=0#turn">Link</a>
      </div>
    </figure>
    <div id="cues">
      ${passage("start")}
      ${passage("column")}
      ${passage("turn")}
      ${passage("compare")}
    </div>
  </div>
  <section id="why">
    <h2>Does it work for any point?</h2>
    <p>At 90°, cosine is 0 and sine is 1. The matrix sends the horizontal component up and the vertical component left.</p>
    <div class="formula">${written(quarter)}</div>
    <p>Now write the same point as <i>z</i> = <i>x</i> + <i>iy</i>. Multiply by <i>i</i> and use <i>i</i>² = −1.</p>
    <div class="formula">${written(complexTurn)}</div>
    <p>Read off the real and imaginary parts. Both descriptions give (−<i>y</i>, <i>x</i>).</p>
  </section>
  <section id="angles">
    <h2>Where do the coordinates match?</h2>
    <p>Choose an angle to see the point on the circle. Values are rounded to three decimal places.</p>
    <table aria-label="Angles on the unit circle">
      <thead><tr><th scope="col">θ</th><th scope="col">cos θ</th><th scope="col">sin θ</th><th scope="col"><i>z</i></th></tr></thead>
      <tbody>${[0,30,45,60,90].map(d=>{
        const {degrees,x,y,z}=coordinates(turn(d));
        return `<tr><th scope="row"><a href="?angle=${d}#turn">${degrees}</a></th><td>${x}</td><td>${y}</td><td>${z}</td></tr>`;
      }).join("")}</tbody>
    </table>
  </section>`;
}
