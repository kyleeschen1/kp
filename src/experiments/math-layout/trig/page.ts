import {row,exp} from "../course/catalog.ts";
import {inlineMath as math,equationSvg} from "../passage/written.ts";
import {chart,drawing,radius,opening,type Leg} from "./model.ts";

function graph(){
  const first=drawing(opening);
  const grid=[-4,-3,-2,-1,1,2,3,4].map(i=>{
    const x=i*radius/4;
    return `M${x} -126V126M-126 ${x}H126`;
  }).join("");
  const waveGrid=Array.from({length:5},(_,i)=>`M${chart.x+i*chart.length/4} -106V106`).join("");
  const labels=["0°","180°","360°"].map((s,i)=>
    `<text x="${chart.x+i*chart.length/2}" y="139">${s}</text>`).join("");
  return `<figure>
    <svg class="diagram" viewBox="${first.viewBox}" aria-label="Unit circle with a moving radius" role="group">
      <g aria-hidden="true">
        <path class="grid" d="${grid}"/>
        <path class="axes" d="M-132 0H132M0 -132V132"/>
        <circle class="rim" r="${radius}"/>
        <g class="labels" id="scale">
          <text x="-121" y="20">−1</text><text x="116" y="20">1</text>
          <text x="-13" y="-111">1</text><text x="-16" y="121">−1</text>
          <text class="var" x="144" y="5">x</text><text class="var" x="0" y="-139">y</text>
        </g>
        <path id="length" class="red" opacity="0" d="${first.rim}"/>
        <path id="turn" class="red" d="${first.angle}"/>
        <g id="theta" transform="translate(${first.label})" class="red" font-size="22">${equationSvg("θ")}</g>
        <path id="horizontal" class="blue leg" opacity="0"/>
        <path id="vertical" class="red leg" opacity="0"/>
        <path id="radius" class="blue" d="M0 0L${first.point}"/>
        <g id="trace" opacity="0">
          <path class="grid" d="${waveGrid}M162 -106H510M162 106H510"/>
          <path class="axes" d="M162 0H518M162 -124V124"/>
          <g class="labels" id="wave-scale">${labels}</g>
          <path id="curve" class="red"/>
          <path id="guide" class="red"/>
          <circle id="tip" class="red" r="7"/>
        </g>
      </g>
      <g id="point" transform="translate(${first.point})">
        <circle id="mark" class="blue" r="4.6"/><circle id="hit" class="hit" fill="transparent" r="24"/>
      </g>
    </svg>
    <figcaption>${math("θ=")}<span id="value">${first.readout}</span></figcaption>
  </figure>`;
}

function leg(id:Leg){
  const fn=id==="x"?"cos":"sin";
  return `<button disabled data-leg="${id}">${math(row(id+"=",{fn},"θ"))}</button>`;
}

export function trigPage(){
  return `<article>
    <h1>Intuitions in trigonometry</h1>
    <p>Imagine a point moving steadily around a circle. If you could see only its height, what would its motion look like?</p>
    ${graph()}
    <div class="rail">
      <section id="angle">
        <h2><a href="#angle">What an angle measures</a></h2>
        <p>Start at the rightmost point. Turn the blue radius counterclockwise. The red arc shows how far you’ve turned. We call that angle ${math("θ")}.</p>
        <p><span class="interactive">Drag the point to the top. </span>A quarter turn is 90°.</p>
      </section>
      <section id="radians">
        <h2><a href="#radians">Why radians?</a></h2>
        <p>Imagine bending a second copy of the radius along the rim. When the red arc is one radius long, the angle is <i>one radian</i>, about 57.3°.</p>
        <p>Double the circle’s size and both lengths double. Their ratio stays the same. The whole rim is ${math("2π")} radii long, so one turn is ${math("2π")} radians.</p>
      </section>
      <section id="coordinates">
        <h2><a href="#coordinates">Where sine and cosine come from</a></h2>
        <p>Give the circle a radius of one. On this <i>unit circle</i>, the point’s horizontal position is ${leg("x")}. Its height is ${leg("y")}.</p>
        <p><button id="reflect" class="interactive" hidden>Reflect the point</button><span class="fallback">Reflect the point</span> across the vertical axis. The horizontal position changes sign. The height stays the same.</p>
        <p>That’s why 45° and 135° have the same sine.</p>
      </section>
      <section id="identity">
        <h2><a href="#identity">Why the squares add to one</a></h2>
        <p>The blue radius is the hypotenuse of a right triangle. Its legs have lengths ${math("|x|")} and ${math("|y|")}. By Pythagoras, ${math(row(exp("x"),"+",exp("y"),"=1"))}.</p>
        <p>Write the coordinates by their other names.</p>
        <p class="equation">${math(row(exp({fn:"cos"}),"θ+",exp({fn:"sin"}),"θ=1"))}</p>
        <p>The triangle changes shape as the point moves. The radius always has length one.</p>
      </section>
      <section id="wave"><div class="hold">
        <h2><a href="#wave">How a circle draws a wave</a></h2>
        <p>Start again on the right. As the point turns, plot its height against the angle. Each quarter turn takes the same horizontal space.</p>
        <p>Read the heights in order. Zero, one, zero, minus one, then zero again. That’s one period of ${math(row({fn:"sin"},"θ"))}.</p>
      </div></section>
    </div>
  </article>`;
}
