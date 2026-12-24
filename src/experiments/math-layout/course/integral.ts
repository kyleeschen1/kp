import { integralSteps,smallFrames } from "./integral-steps.ts";
import { proofPlayer } from "./proof-player.ts";
import { draw } from "../slot-player.ts";
import { layout } from "../layout.ts";

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="formula math-scroll" role="img" aria-label="q equals x squared plus two x plus five. q prime equals two x plus two." style="padding: .6em 0"></div>
    <div id="recognize"></div>
    <p class="crosslink"><a href="night.html?view=near-misses&at=1000">Change 3 to 2 and compare the other numerators</a></p>`;
  root.querySelector(".formula")!.append(draw(layout({row:["q=",{base:"x",sup:"2"},"+2x+5"]})),
    "  ",draw(layout("q′=2x+2")));
  const params=new URLSearchParams(location.search);
  const original=params.get("frame")==="small";
  const control=document.createElement("a");
  control.textContent=original?"Compare full-size frames":"Compare the original shrinking frames";
  control.addEventListener("click",link);
  function link(){
    params.set("frame",original?"readable":"small");
    params.set("at",root.querySelector<HTMLInputElement>(".timeline input")!.value);
    control.href="?"+params;
  }
  root.querySelector(".crosslink")!.before(control);
  const player=proofPlayer(root.querySelector("#recognize")!,original?smallFrames:integralSteps);
  link();
  return player;
}
