import {drawBox,paintMark,place} from "../face/paint.ts";
import {typeset} from "../face/typeset.ts";
import {lookup} from "../face/math-face.ts";
import {svg} from "../night/dom.ts";
import {timeline} from "../night/timeline.ts";
import {distributionMs} from "../lesson-time.ts";
import {reservation,expression} from "./reservation.ts";
import {notationView} from "../course/notation-view.ts";
import "./spacing.css";

type Space=ReturnType<typeof reservation>;
function reserve(host:HTMLElement,plan:Space,fixed:boolean){
  const h=Math.max(plan.full.rise,plan.end.rise)+.15;
  const d=Math.max(plan.full.depth,plan.end.depth)+.15;
  const canvas=svg(host,"svg",{"aria-hidden":"true",viewBox:`0 ${-h} ${plan.full.width} ${h+d}`});
  canvas.style.width=plan.full.width+"em";
  canvas.style.height=(h+d)+"em";
  canvas.style.verticalAlign=(-d)+"em";
  const paths=plan.sample(0).marks.map(m=>{
    const path=paintMark(canvas,m);
    if(["top","bottom","one"].includes(m.roles[0]!))path.setAttribute("color","var(--accent)");
    return path;
  });
  const tail=document.createElement("span");
  tail.textContent=" for b ≠ 0.";
  host.append(tail);
  return (frame:ReturnType<Space["sample"]>)=>{
    // Only the inline advance changes. A changing viewBox quantizes the
    // scale to CSS pixels and makes even the pinned equals sign drift.
    if(!fixed)canvas.style.marginInlineEnd=(frame.width-plan.full.width)+"em";
    frame.marks.forEach((m,i)=>{
      const path=paths[i]!;
      place(path,m);
      path.setAttribute("visibility",m.size?"visible":"hidden");
      if(m.kind==="rule")path.setAttribute("d",`M0 ${-m.height/2}h${m.width}v${m.height}H0Z`);
    });
  };
}

export function mount(root:HTMLElement){
  root.innerHTML=`<p class="panel">Suppose a ≥ 0 and b ≠ 0. Cancel both copies of b². The denominator becomes 1. Follow the bar, the radical and the subscript on v.</p>
    <div class="pairing vacancies">
      <section><h2>Keep the line width</h2><p class="reservation"></p></section>
      <section><h2>Return the space to the sentence</h2><p class="reservation"></p></section>
    </div>
    <div class="clock"></div>
    <p class="lesson-note">The blank holds the dimensions of both factors while the 1 appears. Then the fraction narrows, the roof follows and the final term moves left. The equals sign stays put.</p>
    <details class="lesson-note"><summary>Read the two equations</summary><div class="formula"></div><div class="formula"></div></details>
    <section class="line" id="pairs"><div class="controls"><h2>When do italic letters touch?</h2>
      <select aria-label="Letter pair">${["VV","PT","Vb","Vx","ab","WA"].map(k=>`<option>${k}</option>`).join("")}</select></div>
      <div class="pairing">
        <div><p class="note">Nominal advances</p><div class="two-letters"></div></div>
        <div><p class="note">With contour spacing</p><div class="two-letters"></div></div>
      </div><p id="change"></p></section>`;
  const plan=reservation();
  const views=Array.from(root.querySelectorAll<HTMLElement>(".reservation"),(el,i)=>{
    el.setAttribute("role","img");
    el.setAttribute("aria-label","Cancel b squared in the fraction under the root. Read both equations below.");
    return reserve(el,plan,!i);
  });
  root.querySelectorAll<HTMLElement>(".formula").forEach((el,i)=>notationView(el,expression(i?"released":"full")));
  const pair=root.querySelector("select")!;
  function update(){
    const s=pair.value,box=typeset(s);
    const w=lookup(s[0]!,"left").width,extra=box.marks[1]!.x-w;
    const nominal={...box,width:box.width-extra,marks:box.marks.map((m,i)=>i?{...m,x:w}:m)};
    root.querySelectorAll<HTMLElement>(".two-letters").forEach((el,i)=>{
      el.replaceChildren();drawBox(el,i?box:nominal,s);
    });
    root.querySelector("#change")!.textContent=extra?`The pair needs ${extra.toFixed(3)} em of additional space.`:
      "These letters clear each other without an adjustment.";
  }
  pair.onchange=update;
  update();
  return timeline(root.querySelector(".clock")!,{
    label:"Cancel and close the gap",id:"reservation",durationMs:distributionMs,initial:.49,
    stops:["Both factors","Reserve","Release"],
    reading:t=>t<.6?"Cancel the factors":t<1?"Keep their space":t<1.88?"Reflow the root and its neighbors":"The line settles",
    paint:p=>{const frame=plan.sample(p);views.forEach(f=>f(frame));}
  });
}
