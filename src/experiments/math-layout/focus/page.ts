import {exp,frac,row} from "../course/catalog.ts";
import {written,equationSvg,inlineMath as math} from "../passage/written.ts";
import {palette} from "../parabola/source.ts";
import {plot,views,number,minimum,maximum,sample} from "./model.ts";
import {coordinates,geometry} from "./drawing.ts";

const inks={...palette,height:"#d69984",slope:"#c3a3ce",input:"#d6b675"};
const colors=Object.entries(inks).map(([key,val])=>"--"+key+":"+val).join(";");
const at=sample(2);
const frame=plot(900,448);
const first=geometry(frame,at);
const title={graph:"Graph",equation:"Equation",table:"Table",derivative:"Derivative"};

function axes(){
  return `<g class="reference"><g class="field">${coordinates(frame)}</g>
    <g class="math x" transform="translate(875 278)">${equationSvg("x")}</g>
    <g class="math y" transform="translate(464 8)">${equationSvg("y")}</g></g>`;
}
function graph(){
  return `<div class="plane main-graph" id="graph">
    <svg viewBox="0 0 900 448" role="img" aria-label="Parabola, with a point at (2, 2)">
      ${axes()}
      <g data-entity="plot.height">
        <path class="guide" d="${first.vertical}"/>
        <path class="curve" d="${frame.curve}"/>
        <g class="math name" transform="translate(312 84)">${equationSvg("f(x)")}</g>
        <g class="marker" transform="${first.marker}"><circle r="5.5"/><circle r="18" class="handle"/></g>
        <text class="pair" transform="${first.label}">${first.text}</text>
      </g>
      <g class="tangent" transform="${first.tangent}" data-entity="plot.slope">
        <path d="M-75 0H-9M9 0H75"/>
      </g>
    </svg>
  </div>
  <div class="plane rate-graph" id="derivative">
    <svg viewBox="0 0 900 448" role="img" aria-label="Derivative, with a point at (2, 2)">
      ${axes()}
      <g data-entity="plot.slope">
        <path class="guide" d="${first.slopeGuide}"/>
        <path class="curve" d="${frame.derivative}"/>
        <g class="math name">${equationSvg("f′(x)")}</g>
        <g class="marker" transform="${first.rate}"><circle r="9"/></g>
      </g>
    </svg>
  </div>`;
}

function rules(){
  return `<div class="plane notation" id="equation"><div class="ink">
    <button data-entity="rule.height" data-inspect="height" type="button">
      <span>Height</span>${written(row("f(x)","=",frac(exp("x"),"2")))}
    </button>
    <button data-entity="rule.slope" data-inspect="slope" type="button">
      <span>Slope</span>${written(row("f′(x)","=","x"))}
    </button>
  </div></div>`;
}
function table(){
  const rows=Array.from({length:maximum-minimum+1},(_,i)=>{
    const r=sample(minimum+i);
    return `<tr data-x="${r.x}" ${r.x===at.x?'aria-current="true"':""}>
      <th scope="row"><button type="button" aria-label="Set x to ${r.x}">${number(r.x)}</button></th>
      <td data-entity="rows.height">${number(r.height)}</td>
      <td data-entity="rows.slope">${number(r.slope)}</td></tr>`;
  }).join("");
  return `<div class="plane notation" id="table">
    <table class="ink" aria-label="Height and slope by input">
      <thead><tr><th scope="col">${math("x")}</th>
      <th scope="col"><button type="button" data-inspect="height">${math("f(x)")}</button></th>
      <th scope="col"><button type="button" data-inspect="slope">${math("f′(x)")}</button></th></tr></thead>
      <tbody>${rows}
        <tr id="fractional" hidden><th scope="row"></th>
          <td data-entity="rows.height"></td><td data-entity="rows.slope"></td></tr>
      </tbody>
    </table>
  </div>`;
}
const tuning=[
  ["depth","Perspective"],["glow","Luminous focus"],["shadow","Cast shadow"],
  ["occlude","Ink occlusion"],["dim","Recede surrounding ink"]
] as const;

export function focusPage(){
  const article=`<header>
    <h1>Height and slope</h1>
    <button id="beside" type="button" aria-pressed="false" class="interactive">
      <svg aria-hidden="true" viewBox="0 0 24 18"><path d="M1 2H10V16H1ZM14 2H23V16H14Z"/></svg>
      <span>Compare</span>
    </button>
  </header>
  <nav class="interactive" aria-label="Representations">
    ${views.map(id=>`<button type="button" data-view="${id}" aria-controls="${id}" aria-pressed="${id==="graph"}">${title[id]}</button>`).join("")}
  </nav>
  <div class="stage" data-main="graph">
    ${graph()}${rules()}${table()}
  </div>
  <div class="readings">
    <label for="input">${math("x=")} <span id="x-value">2</span></label>
    <input class="interactive" id="input" type="range" min="${minimum}" max="${maximum}" value="2" step=".1" aria-label="Input x">
    <button type="button" data-inspect="height" data-entity="reading.height">Height <span id="height">2</span></button>
    <button type="button" data-inspect="slope" data-entity="reading.slope">Slope <span id="slope">2</span></button>
  </div>
  <p class="lesson"><span id="observation">At 2, the height and slope happen to be equal.</span>
    <button type="button" id="example" class="interactive"><span>Try ${math("x=3")}.</span><span hidden>Return to ${math("x=2")}.</span></button></p>
  <p class="hint interactive">Hold a view to preview it. Select Height or Slope to follow it.</p>
  <details hidden><summary>Drawing settings</summary>
    ${tuning.map(([id,label])=>`<label><input type="checkbox" value="${id}" checked>${label}</label>`).join("")}
    <label>Tilt <input type="range" min="0" max="22" step="1" value="11" id="tilt"></label>
  </details>`;
  return {colors,article};
}
