import type {Notation} from "../cases.ts";
import {row,exp,sub,part} from "../course/catalog.ts";
import {equationSvg,inlineMath as math,written} from "../passage/written.ts";
import {basis,unit,vector,type Target} from "./model.ts";

const label=(s:string)=>sub({fenced:"v",left:"[",right:"]"},s);
const col=(id:string,a:number,b:number):Notation=>({matrix:[
  [part("first",String(a),id+".first")],[part("second",String(b),id+".second")]]});
const original=col("A",vector.x,vector.y);
const end=basis(90);
const round=(n:number)=>Math.round(n);
const result=col("B",round(end.first),round(end.second));
const matrix:Notation={matrix:[end.one.x,end.one.y].map((x,i)=>[
  part("one",String(round(x)),"one."+i),part("two",String(round(i?end.two.y:end.two.x)),"two."+i)])};

const arrow=`<g class="fixed">
      <g transform="rotate(${-Math.atan2(vector.y,vector.x)*180/Math.PI})">
        <path class="shaft" d="M0 0H${unit*Math.hypot(vector.x,vector.y)-6}"/>
        <path transform="translate(${unit*Math.hypot(vector.x,vector.y)} 0)" d="M0 0l-13 -5 3 5 -3 5Z"/>
      </g>
      <circle r="2.8"/>
      <g class="v-label" transform="translate(103 -68)" font-size="22">${equationSvg("v")}</g>
    </g>`;

function frame(id:"A"|"B"){
  const grid=Array.from({length:19},(_,i)=>{
    const p=(i-9)*unit/2;
    return p?`M${p} -240V240M-240 ${p}H240`:"";
  }).join("");
  const ticks=[-2,-1,1,2].map(i=>`M${i*unit} -4v8M-4 ${i*unit}h8`).join("");
  const tags=id==="A"?["x","y"]:[sub("b","1"),sub("b","2")];
  const direction=(k:"one"|"two",leg:"first"|"second",i:number)=>`
    <g transform="rotate(${-90*i})">
      <path class="axes" d="M-121 0H120"/>
      <path class="positive" d="M124 0l-9 -4v8Z"/>
      <g class="unit" data-entity="plot.${k}">
        <path class="stroke" d="M0 0H44"/><path d="M48 0l-9 -5v10Z"/>
        <path class="touch" data-pick="${k}" d="M0 0H48"/>
      </g>
      <g class="leg" data-entity="plot.${leg}" opacity="0">
        <path class="stroke" d="M0 0H48"/>
        <path class="touch" data-pick="${leg}" d="M0 0H48"/>
      </g>
      ${id==="B"&&i===0?'<circle class="grip" r="24" cx="117" fill="transparent"/>':""}
      <g transform="translate(137 0)"><g class="upright" transform="rotate(${90*i})">
        <g transform="translate(${id==="A"?-5:-8} -7)" font-size="19">${equationSvg(tags[i]!)}</g>
      </g></g>
    </g>`;
  return `<svg class="plane" id="${id}" viewBox="-173 -151 346 302" aria-hidden="true">
    <defs><clipPath id="clip-${id}"><rect x="-165" y="-123" width="330" height="246"/></clipPath></defs>
    <g class="hinge">
      <g clip-path="url(#clip-${id})"><path class="grid" d="${grid}"/></g>
      <g class="axes-group">
        <path class="ticks" d="${ticks}"/>
        ${id==="A"?`<g class="scale-labels">
          <text x="${unit}" y="19">1</text><text x="${unit*2}" y="19">2</text>
          <text x="-13" y="${-unit+5}">1</text></g>`:""}
        ${direction("one","first",0)}${direction("two","second",1)}
      </g>
    </g>
    ${id==="B"?arrow:""}
  </svg>`;
}

function pick(role:Target,name:string){
  return `<button type="button" disabled data-pick="${role}" aria-label="${name}" aria-pressed="false"></button>`;
}
function interactive(n:Notation,isMatrix=false){
  return `<span class="selectable ${isMatrix?"columns":"rows"}">
    ${written(n,true)}
    ${isMatrix?pick("one","First basis vector, up")+pick("two","Second basis vector, left"):
      pick("first","First coordinate")+pick("second","Second coordinate")}
  </span>`;
}

// The live digits move over a fixed aperture. All ten outlines are prepared
// by KP Equation once, with the same advance as the static coordinate ink.
function digit(){
  return `<svg class="digit" viewBox="0 0 10 20" aria-hidden="true"><use href="#numerals"/></svg>`;
}
function readout(){
  const number=`<span class="decimal"><span class="sign">−</span>${digit()}.${digit()}${digit()}</span>`;
  return `<svg class="bank" aria-hidden="true"><defs><g id="numerals" font-size="20">${
    Array.from({length:10},(_,i)=>`<g transform="translate(0 ${20*i+3})">${equationSvg(String(i))}</g>`).join("")
  }</g></defs></svg>
  <div class="meter" role="img" aria-label="Coordinates in the turning frame">
    <span class="degrees">${digit()}${digit()}°</span>
    <span class="live-column">${number}${number}</span>
  </div>`;
}

function figure(){
  return `<figure data-step="vector" data-front="A">
    <div class="drawing" role="img" aria-label="A fixed vector from the origin to two right and one up">
      ${frame("A")}${frame("B")}
      <svg class="plane" id="arrow" viewBox="-173 -151 346 302" aria-hidden="true">${arrow}</svg>
    </div>
    <figcaption>
      <div class="show-start">${math("v=")}${interactive(original)}</div>
      ${readout()}
      <div class="choose">
        <button data-frame="A" aria-pressed="false">${written(row(label("A"),"=",original))}</button>
        <button data-frame="B" aria-pressed="true">${written(row(label("B"),"=",result))}</button>
      </div>
      <div class="show-matrix">
        <span>${math("B=")}${interactive(matrix,true)}</span>
        <span>${math(row(label("B"),"="))}${interactive(result)}</span>
      </div>
    </figcaption>
  </figure>`;
}

export function basisPage(){
  return `<article>
    <h1>Changing your coordinates</h1>
    <p>Can a vector change its coordinates without moving?</p>
    ${figure()}
    <div class="rail">
      <section id="vector">
        <h2><a href="#vector">One arrow</a></h2>
        <p>The arrow has a length and a direction. Keep your eye on its tip. It will stay in exactly the same place as the axes turn.</p>
      </section>
      <section id="components"><div class="hold">
        <h2><a href="#components">Two steps to the tip</a></h2>
        <p>Go <button type="button" disabled data-pick="first">two units right</button>, then <button type="button" disabled data-pick="second">one unit up</button>. Those two numbers are the coordinates of ${math("v")} in the usual basis, ${math("A")}.</p>
        <p>Each basis vector tells us the direction and size of one step.</p>
      </div></section>
      <section id="rotate"><div class="hold">
        <h2><a href="#rotate">Turn the axes</a></h2>
        <label class="slider"><input type="range" min="0" max="90" step="1" value="0" aria-label="Turn the basis in degrees"></label>
        <p><span class="action-inline">Scroll or drag the first axis </span><span class="offline">Turn the axes </span>counterclockwise. After a quarter turn, it points up and the second axis points left.</p>
        <p>To reach the same tip, go one unit up and two units <i>against</i> the second direction. That gives ${math("−2")} for the second coordinate.</p>
      </div></section>
      <section id="compare">
        <h2><a href="#compare">Two descriptions of one vector</a></h2>
        <p>In ${math("A")}, we go right and then up. In the new basis ${math("B")}, we go up and then right. Both routes end at the same point.</p>
        <p class="action">Select either column to bring its grid forward. <button id="split" aria-pressed="false">Compare side by side</button></p>
      </section>
      <section id="matrix">
        <h2><a href="#matrix">Why the inverse?</a></h2>
        <p>Write the new basis vectors as columns of ${math("B")}. The <button type="button" disabled data-pick="one">first column</button> points up. The <button type="button" disabled data-pick="two">second column</button> points left.</p>
        <p class="equation">${written(row(matrix,result,"=",original))}</p>
        <p>Multiplying by ${math("B")} takes the new coordinates back to the original ones. To go the other way, undo that multiplication.</p>
        <p class="equation">${written(row(label("B"),"=",exp("B","-1"),"v"))}</p>
      </section>
    </div>
    <details hidden><summary>Drawing settings</summary>
      <label><input type="checkbox" id="glow" checked> Local glow</label>
      <label><input type="checkbox" id="dim" checked> Quiet surrounding ink</label>
      <label><input type="checkbox" id="depth" checked> Tilt the other grid</label>
    </details>
  </article>`;
}
