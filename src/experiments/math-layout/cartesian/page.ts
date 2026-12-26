import {initialSettings,names} from "./optics.ts";
import {sectionMarkup} from "./section.ts";
import {inlineMath} from "../passage/written.ts";
import {row,exp} from "../course/catalog.ts";
import type {Notation} from "../cases.ts";
import {figure} from "./plate.ts";
import {controls,keys,motion,readout,studies,unit,views,type Id,type Key} from "./studies.ts";

const formulas:Record<Id,Notation[]>={
  circle:[row(exp("x"),"+",exp("y"),"=1")],
  line:["y=0.5x+1"],
  parabola:[row("y=",exp("x"),"-1")],
  sine:[row("y=",{fn:"sin"},"x")],
  intersection:[row("y=",exp("x")),"y=x+2"],
  secant:[row("y=",exp("x")),"m=2+h"],
  normal:["μ=0","σ=1"],
  market:["S=0.6Q+2","D=8-0.6Q"],
  transform:[{matrix:[["1","0.8t"],["0","1+0.5t"]]}],
  piecewise:["x+1","0.5x-1"]
};
const symbols=["θ","π","−π","2π","−2π","S","D"];
const notate=(v:string)=>symbols.includes(v)?inlineMath(v.replace("−","-")):v;
function knob(key:Key){
  const [title,base,min,max,step]=controls[key];
  return `<label class="knob"><span>${title}</span><output for="${key}">${unit(key,base)}</output>
    <input type="range" id="${key}" min="${min}" max="${max}" step="${step}" value="${base}"></label>`;
}
const shortNames={axes:"Axes",major:"Major",minor:"Fine"};
function tools(){
  return `<nav aria-label="Drawing controls" hidden>
    <div class="bar">
      <label class="choose"><span class="native-reading">Jump to specimen</span><select id="jump"><option value="" disabled selected>Jump to…</option>
        <option value="saddle">Saddle section</option>
        ${studies.map(({id,title},i)=>`<option value="${id}">${String(i+1).padStart(2,"0")}　${title}</option>`).join("")}
      </select></label>
      <label><span class="native-reading">Grid treatment</span><select id="view"><option value="all">Compare</option>
        ${views.map(mode=>`<option value="${mode}">${shortNames[mode]}</option>`).join("")}
      </select></label>
      <label><span class="native-reading">Maximum plot width</span><select id="width"><option value="auto">Fit</option>
        ${[320,390,480].map(n=>`<option value="${n}">${n} px</option>`).join("")}
      </select></label>
      <label><span class="native-reading">Theme</span><select id="theme">${names.map(name=>`<option>${name}</option>`).join("")}</select></label>
      ${knob("weight")}
      <button id="tune" aria-controls="tuning" aria-expanded="false">Tune <span aria-hidden="true">+</span></button>
    </div>
    <div id="tuning" hidden>
      <div class="settings">${keys.filter(k=>k!=="weight").map(knob).join("")}</div>
      <div class="palette">
        <label><input type="color" id="paper">Paper</label>
        <label><input type="color" id="ink">Ink color</label>
        <button id="reset">Reset</button>
        <button id="copy">Copy link</button>
        <span role="status"></span>
      </div>
    </div>
  </nav>`;
}

export function cartesianPage(){
  const defaults=initialSettings("Paper");
  return `<header>
    <h1>Cartesian studies</h1>
    <p>Compare three grids, then follow a section from a surface to a plane.</p>
  </header>
  ${tools()}
  <main>
  ${studies.map((s,i)=>{
    const m=motion(s.id),t=m?.initial??0;
    const formula=formulas[s.id].map(f=>inlineMath(f)).join('<span class="sep"></span>');
    return `<section id="${s.id}" aria-labelledby="${s.id}-title">
      <div class="heading"><h2 id="${s.id}-title"><span>${String(i+1).padStart(2,"0")}</span>${s.title}</h2>
        <div class="formula">${formula}</div>
        ${m?`<div class="motion" hidden>
          <button aria-label="Play ${s.title}">Play</button>
          <input aria-label="${m.name}" type="range" min="0" max="100" step="1" value="${100*t}">
          <output>${readout(s.id,t)}</output>
        </div>`:""}
      </div>
      <div class="plates">${views.map(v=>figure(s,v,defaults,t,notate)).join("")}</div>
      <p>${s.note}</p>
    </section>${i===0?sectionMarkup(v=>inlineMath(v==="surface"?row("4z=",exp("x"),"-",exp("y")):v)):""}`;
  }).join("")}
  </main>
  <template id="glyphs">${symbols.map(v=>`<span data-symbol="${v}">${notate(v)}</span>`).join("")}</template>`;
}
