import {circlePlot,matrixView} from "../rotation/page.ts";
import {complexTurn,coordinates,quarter,turn} from "../rotation/model.ts";
import {written,inlineMath} from "../passage/written.ts";
import {valueGraph} from "../passage/value-graph.ts";
import {initialInput} from "../passage/definition.ts";
import {lessons,type Lesson} from "./score.ts";

function drawing(prefix:string,degrees:number){
  return `<div class="drawing">${circlePlot(prefix,degrees)}
    <span class="degrees" aria-hidden="true">${coordinates(turn(degrees)).degrees}</span>
  </div>`;
}

function study(){
  return `<section id="graph-study" aria-labelledby="study-title">
    <h2 id="study-title">A curve and a turn</h2>
    <div class="samples">
      <div class="pair-graphs">${valueGraph("f",initialInput)}</div>
      <figure><figcaption>${inlineMath("θ")} = 45°</figcaption>${drawing("study-",45)}</figure>
    </div>
    <p>Scroll to turn the vector.</p>
  </section>`;
}

function slider(id:string,title:string){
  return `<div class="track" hidden>
    <input type="range" id="${id}-angle" aria-label="${title} in degrees" min="0" max="90" step="0.1" value="0">
  </div>`;
}

function block({id,title,matrix,cues}:Lesson){
  return `<section class="block" id="${id}" aria-labelledby="${id}-title">
    <div class="head">
      <header>
        <h2 id="${id}-title">${title}</h2>
        ${matrix?'<button class="form" aria-controls="matrix-symbols matrix-numbers" hidden>Numbers</button>':''}
        <a class="link" aria-label="Link to this moment in ${title}" href="#${id}" hidden>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2"/></svg>
        </a>
        <button class="fold" hidden aria-expanded="true" aria-controls="${id}-illustration ${id}-captions" aria-label="Collapse ${title}">−</button>
      </header>
      <div class="illustration" id="${id}-illustration">
        <figure>
          ${drawing(id+"-",0)}
          ${matrix?matrixView(id+"-"):""}
        </figure>
      </div>
    </div>
    <div class="captions" id="${id}-captions">
      <span class="pointer" aria-hidden="true"></span>
      ${cues.map(item=>`${item.kind==="transform"?slider(id,title):""}<p id="${id}-${item.id}" data-kind="${item.kind}">${item.text}</p>`).join("")}
    </div>
  </section>`;
}

export function captionPage(){
  return `<span class="viewport" aria-hidden="true"></span>${study()}<h1>Why does multiplying by <i>i</i> turn a point?</h1>
  <p>Picture the number 1 on the unit circle.</p>
  ${block(lessons[0])}
  <p>What does a turn through an angle ${inlineMath("θ")} do to the coordinates?</p>
  ${block(lessons[1])}
  <h2>What about any point?</h2>
  <p>The second column tells us where the upward direction goes. It turns left. Together the columns send (<i>x</i>, <i>y</i>) to (−<i>y</i>, <i>x</i>).</p>
  <div class="formula">${written(quarter)}</div>
  <p>The point (<i>x</i>, <i>y</i>) represents the number <i>x</i> + <i>iy</i>. Multiply by <i>i</i>. Since <i>i</i>² = −1, the same two coordinates appear.</p>
  <div class="formula">${written(complexTurn)}</div>
  <h2>Revisit a turn</h2>
  <p>Choose an angle to see it in either view. Values are rounded to three decimal places.</p>
  <table class="reference">
    <thead><tr><th>Circle</th><th>Matrix</th><th>cos ${inlineMath("θ")}</th><th>sin ${inlineMath("θ")}</th></tr></thead>
    <tbody>${[0,30,45,60,90].map(d=>{
      const {degrees,x,y}=coordinates(turn(d));
      return `<tr>${lessons.map(b=>`<td><a href="?angle=${d}#${b.id}" aria-label="${b.title} at ${degrees}">${degrees}</a></td>`).join("")}<td>${x}</td><td>${y}</td></tr>`;
    }).join("")}</tbody>
  </table>`;
}
