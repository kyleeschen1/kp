import "katex/dist/katex.css";
import plan from "virtual:kp-prepared-slot";
import {stops} from "../slot-sample.ts";
import {flat} from "./paint-flat.ts";
import {sampler,type Role,type Sample} from "./paint-sample.ts";
import {cameraControls} from "./paint-controls.ts";
import {timeline} from "./timeline.ts";
import "./two-paints.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel paints">
    <div class="pairing">
      <figure><figcaption class="eyebrow">Retained SVG</figcaption><div id="svg" class="paint-host"></div></figure>
      <figure><figcaption class="eyebrow">Flat HTML</figcaption><div id="html" class="paint-host"></div></figure>
    </div>
    <p class="paint-key">The numerator a(b + c) becomes ab + ac. The denominator is d + 1, with d ≠ −1.</p>
    <div class="scrub"></div>
    <div class="controls line" id="mark"><label><input type="checkbox" checked> Show baseline and hit targets</label>
      <span id="pick" role="status"></span></div>
    <div class="camera line"><h3>What can the camera see?</h3>
      <div class="controls"></div>
      <p class="camera-note note" role="status"></p>
      <div class="world" hidden></div>
      <p class="note legend" hidden>The first sphere follows the original a. The second follows its copy.
        Choose Split, then Edge on. The flat views keep both factors available.</p>
    </div>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const sample=sampler(plan);
  let selected:Role="copy",current:Sample=sample(0);
  function pick(role:Role){
    player.pause();
    selected=role;
    paintState();
  }
  const views=[flat(at("#svg"),"svg",plan,pick),flat(at("#html"),"html",plan,pick)];
  const check=root.querySelector<HTMLInputElement>("#mark input")!;
  check.onchange=()=>at(".paints").classList.toggle("quiet",!check.checked);
  const choice=():Role=>current.split?selected:"factor";
  const camera=cameraControls(at(".camera"),pick,()=>[current,choice()]);
  function paintState(){
    const key=choice();
    const label=current.split?(key==="copy"?"Second a · the factor in ac":"First a · the factor in ab"):"The original a · common to both products";
    if(at("#pick").textContent!==label)at("#pick").textContent=label;
    for(const show of views)show(current,key);
    camera.paint(current,key);
  }
  const player=timeline(at(".scrub"),{id:"two-paints",label:"Compare painted positions",
    stops:stops.map(s=>s==="Distribute"?"Split":s),initial:.91,durationMs:6900,reading:b=>b>3?"Compare the moving copy with the first a.":
      "Compare the rule and its neighbors in both panels.",
    paint:p=>{current=sample(p);paintState();}});
  return {pause:player.pause,dispose(){
    player.dispose();
    camera.dispose();
    root.replaceChildren();
  }};
}
