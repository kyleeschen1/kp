import "katex/dist/katex.css";
import { tex } from "../cases.ts";
import { draw } from "../ink.ts";
import { comparison } from "./reference-pair.ts";
import { rootStudy } from "./root-study.ts";
import { rootInk } from "./root-ink.ts";
import { timeline } from "./timeline.ts";
import "./root-growth.css";

export function mount(root:HTMLElement) {
  root.innerHTML = `<div class="radicals">
    <div class="controls switches">
      <label><input type="checkbox" id="degree" checked> Index 3</label>
      <label><input type="checkbox" id="squares"> Sum of squares</label>
      <label><input type="checkbox" id="outline"> Redraw the hook</label>
    </div>
    <div class="pairing">
      <section class="panel">
        <div class="eyebrow">Moving construction</div>
        <div id="radical" role="img"></div>
        <p id="measurement" class="note"></p>
        <div class="seek"></div>
      </section>
      <section class="panel">
        <div class="eyebrow">KP · Fixed font glyphs</div>
        <div id="fixed"></div>
        <p class="note line" id="mode"></p>
      </section>
    </div></div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const check=(s:string)=>root.querySelector<HTMLInputElement>(s)!;
  const index = check("#degree"), squares = check("#squares"), redraw = check("#outline");
  const names=["Short","Wider","Taller"];
  const stage=at("#radical");
  function prepare(){
    const study=rootStudy(index.checked,squares.checked);
    const render=rootInk(stage,study,redraw.checked);
    at("#mode").textContent = (redraw.checked ?
      "The hook is one path. Each sample rewrites its outline." :
      "The short stroke moves intact. Only the long diagonal rotates and extends.") +
      " Both constructions use a new hook and keep KP’s body, index and roof positions at each stop.";
    const fixed=at("#fixed");
    const rows=study.states.map(({box,n,hook},i)=>{
      const row = document.createElement("div");
      const title = document.createElement("span"), face=document.createElement("small");
      title.textContent = names[i]!;
      face.textContent=hook.face.split("-")[0]!;
      const drawing=document.createElement("span");
      drawing.setAttribute("role","img");
      drawing.setAttribute("aria-label",tex(n));
      drawing.append(draw(box));
      row.append(title,drawing,face);
      return row;
    });
    fixed.replaceChildren(...rows);
    return (p:number) => {
      at("#measurement").textContent = render(p);
      const which = p*2;
      rows.forEach((node,i)=>node.classList.toggle("current",i===which));
      stage.setAttribute("aria-label",Number.isInteger(which) ? tex(study.states[which]!.n) :
        "Changing the "+(which<1 ? "width":"height")+" of the radical.");
    };
  }
  let paint=prepare();
  const player = timeline(at(".seek"),{id:"root",label:"Change the radical",durationMs:3600,stops:names,
    reading:beat=>beat<=1?"Extend the roof.":"Keep the corner joined.",paint:p=>paint(p)});
  const switches=[index,squares,redraw];
  for (const option of switches) option.onchange=()=>{
    player.pause();
    paint=prepare();
    paint(player.position());
  };
  const original=rootStudy(true,false).states;
  const dispose = comparison(root,[original[0].n,original[2].n]);
  at(".reference-pair summary").textContent="Compare the original indexed example with KaTeX and MathJax";
  return {pause:player.pause,dispose(){
    player.dispose();
    for (const option of switches) option.onchange=null;
    dispose();
  }};
}
