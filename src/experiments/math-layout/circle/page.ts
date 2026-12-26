import {row,exp} from "../course/catalog.ts";
import {inlineMath as math} from "../passage/written.ts";
import {angle,decimal,initial,plates,narrowWave,wave,type Plate} from "./model.ts";
import {polar,strokes,sine,ticks} from "./paths.ts";

const start=angle(initial);
const title={shadows:"Shadows",measure:"Measure",wave:"Wave",powers:"Powers"};
const index=(i:number)=>"0"+(i+1);
const pi=Math.PI;
const each=(size:number,f:(i:number)=>string)=>Array.from({length:size},(_,i)=>f(i)).join("");
const ring=(r:number,cls="fine")=>`<circle class="${cls}" r="${r}"/>`;
function art(id:Plate,chart=wave){
  const ink=strokes(id,start,false,chart);
  const marks=(...keys:string[])=>keys.map(key=>`<path class="${key}" data-mark="${key}" d="${ink[key]}"/>`).join("");
  if(id==="shadows")return `
    <defs><pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
      <path d="M0 0V5" stroke="currentColor" stroke-width="1.4"/></pattern></defs>
    ${marks("cast")}
    ${ring(207,"sun")}
    ${marks("wash")}
    <path class="fine" d="M-231 0H258M0 -220V258"/>
    <path class="rule" d="M-207 249H207M249 -207V207"/>
    <path class="rule" d="M-207 244v10M207 244v10M244 -207h10M244 207h10"/>
    ${marks("guides","baseline","caps","arc","radius")}
    <circle class="hub" r="4"/>
    ${marks("point")}`;
  if(id==="measure")return `
    ${ring(192,"perimeter")}
    <path class="hair" d="M-211 0H208M0 -215V215"/>
    <path class="ruler" d="${each(125,i=>{const t=(i+1)/20;return (i+1)%20?"M"+polar(192,t)+"L"+polar((i+1)%2?196:201,t):"";})}"/>
    <path class="units" d="${each(7,i=>"M"+polar(179,i)+"L"+polar(209,i))}"/>
    <g class="unit-label">${each(7,i=>`<text transform="translate(${polar(230,i)})">${i}</text>`)}</g>
    ${marks("sweep","radius","arc","tangent","tip")}
    <path class="hub" d="M-5 0H5M0 -5V5"/>
    ${marks("point")}`;
  if(id==="wave")return `
    <path class="ruled" d="${each(17,i=>`M${chart.x+i*chart.length/16} -145v290`)}
      ${each(9,i=>`M${chart.x} ${-145+i*36.25}h${chart.length}`)}"/>
    <path class="axis" d="M-169 0H${chart.x+chart.length+18}M0 -165V165"/>
    <path class="ruled" d="M0 -145H${chart.x}M0 145H${chart.x}"/>
    <path class="tickmarks" d="${ticks(147,10,60,5)}"/>
    ${ring(145)}
    <path class="reference" d="${sine(pi*2,chart)}"/>
    <g class="wave-label">${["0°","90°","180°","270°","360°"].map((v,i)=>`<text x="${chart.x+i*chart.length/4}" y="183">${v}</text>`).join("")}</g>
    ${marks("arc","radius","guide","height","trace","head","point")}`;
  return `
    ${ring(249)}${ring(243)}${ring(222)}${ring(209)}
    <path class="filigree" d="${ticks(222,19,360,10)}"/>
    <path class="diamonds" d="${each(12,i=>{
      const t=i*pi/6;
      return "M"+polar(245,t)+"L"+polar(251,t-.01)+"L"+polar(i%3?257:265,t)+"L"+polar(251,t+.01)+"Z";
    })}"/>
    <path class="axis" d="M-209 0H209M0 -209V209"/>
    ${marks("lace","seeds","arc","radius","first")}
    <circle class="start" cx="209" r="5"/>
    ${marks("point")}`;
}
const view={shadows:"-253 -253 544 544",measure:"-266 -266 532 532",wave:"-182 -184 1200 390",powers:"-273 -273 546 546"};
const description={
  shadows:"The point projects onto a horizontal and a vertical ruler.",
  measure:"The blue arc is measured in units of one radius.",
  wave:"The point’s height and the end of the sine curve always line up.",
  powers:"Each chord joins two consecutive powers of the same complex number."
};
function figure(id:Plate){
  return `<figure>
    <svg class="plate" viewBox="${view[id]}" role="img" aria-label="${description[id]}">${art(id)}</svg>
    ${id==="wave"?`<svg class="plate narrow" viewBox="-182 -184 804 410" role="img" aria-label="${description.wave}">${art(id,narrowWave)}</svg>`:""}
    ${id==="shadows"?`<span class="label horizontal">${math("x")}</span><span class="label vertical">${math("y")}</span>`:""}
    ${id==="shadows"||id==="measure"?`<span class="label theta">${math("θ")}</span>`:""}
  </figure>`;
}
const arrow=`<svg viewBox="0 0 28 16" width="28" height="16" fill="none" aria-hidden="true"><path d="M0 8h26m-7-7 7 7-7 7" stroke="currentColor" stroke-width="1.6"/></svg>`;
const action=(label:string)=>`<button class="action" type="button"><span>${label}</span>${arrow}</button>`;
function copy(id:Plate){
  switch(id){
    case "shadows":return `<h1>Two <br><em>shadows</em><b>.</b></h1>
      <p>Turn the radius. Read the cosine on the bottom ruler and the sine on the right. Can you find another angle with the same height?</p>
      <div class="readings">
        <div>${math(row("x=",{fn:"cos"},"θ≈"))}<span data-val="x">${decimal(start.x)}</span></div>
        <div>${math(row("y=",{fn:"sin"},"θ≈"))}<span data-val="y">${decimal(start.y)}</span></div>
      </div>${action("Reflect the point")}`;
    case "measure":return `<h1>How long <br>is a <em>turn?</em></h1>
      <p>Cut a string the length of the radius. Wrap it along the rim. The angle it spans is one radian.</p>
      <div class="measure-value"><span data-val="radians">${decimal(start.radians)}</span> <i>rad</i></div>
      <p class="definition">On a unit circle, the arc length equals the angle in radians.</p>
      ${action("Wrap one radius")}`;
    case "wave":return `<h1>A wave is a turn.</h1>
      <p>Follow the height of the point as it circles. One revolution draws exactly one wave.</p>
      <div class="wave-read">${math(row("y=",{fn:"sin"},"θ≈"))}<span data-val="y">${decimal(start.y)}</span></div>
      ${action("Draw one wave")}`;
    case "powers":return `<h1>An orbit <br><em>of powers</em></h1>
      <p>Choose ${math("z")} on the circle. Start at 1. Each multiplication by ${math("z")} turns the point through the same angle ${math("θ")}. Join each point to the next.</p>
      <div class="power-equation">${math(row(exp("z","n"),"=",{fn:"cos"},"nθ+i",{fn:"sin"},"nθ"))}</div>
      <p class="period" data-val="period">The first 90 steps.</p>
      ${action("Make a five-pointed star")}`;
  }
}
export function circlePage(){
  return `<header><div class="identity"><svg width="33" height="33" viewBox="-17 -17 34 34" aria-hidden="true">
    <circle r="14" fill="none" stroke="currentColor" stroke-width="1.6"/>
    <path d="M0 -14A14 14 0 0 1 0 14Z" fill="currentColor"/>
    <circle cx="-7" r="2.1" fill="currentColor"/></svg>Kinetic Press</div>
    <nav aria-label="Unit circle illustrations">${plates.map(id=>`<a href="#${id}">${title[id]}</a>`).join("")}</nav></header>
    <main>${plates.map((id,i)=>`<article id="${id}" aria-label="${title[id]}">
      <div class="copy"><div class="folio">The unit circle <span></span> ${index(i)} / 04</div>${copy(id)}</div>
      ${figure(id)}
    </article>`).join("")}</main>
    <footer>
      <label for="angle">${math("θ")} <output for="angle">${initial}°</output></label>
      <input type="range" min="0" max="360" step="0.1" id="angle" value="${initial}" aria-label="Angle in degrees">
      <span class="hint">Drag the point or use ← →</span>
      <a href="#measure" id="next">Measure ${arrow}</a>
    </footer>`;
}
