import {LayoutGap} from "./layout-values.ts";
import {button} from "./night/dom.ts";
import {slotPanel} from "./night/slot-panel.ts";
import {monoFamily,playSlot} from "./slot-player.ts";
import type {PreparedFormula} from "./prepared-formula.ts";
import "./prepared-mono.css";

export async function loadControl(repeated:boolean){
  const [file,fonts]=await Promise.all([
    repeated?import("virtual:kp-mono-repeated"):import("virtual:kp-mono-original"),
    document.fonts.load('40px "'+monoFamily+'"').catch(()=>[])
  ]);
  if(!fonts.length)throw new LayoutGap("font","The mono control requires the local KP Regular face.");
  return file.default;
}

export function mountControl(outlet:HTMLElement,formula:PreparedFormula,start:number) {
  const {plan,original,expanded,products}=formula;
  const host=document.createElement("div");
  host.className="mono-trace";
  const panel=slotPanel();
  const slide=panel.querySelector<HTMLElement>(".motion-ink")!;
  slide.setAttribute("aria-label",formula.label);
  const actions=document.createElement("div");
  actions.className="controls choice";
  const status=document.createElement("p");
  status.className="note";
  status.setAttribute("role","status");
  const pair=document.createElement("div");
  pair.className="pairing line";
  const fields=[original,expanded].map((expression,i)=>{
    const section=document.createElement("section");
    const title=i?"After distribution":"Before distribution";
    // These rows are emitted at build time from the checked slot tree.
    // No author-supplied markup or imported TeX is passed to the browser's parser.
    section.innerHTML=`<h3>${title}</h3>${expression.math}`;
    const input=document.createElement("input");
    input.setAttribute("aria-label",title+" in LaTeX");
    input.readOnly=true;
    input.value=expression.text;
    section.append(input);
    button(section,"Select LaTeX",()=>{input.focus();input.select();});
    pair.append(section);
    return input;
  });
  host.append(panel,actions,status,pair);
  outlet.replaceChildren(host);
  const prompt="Choose the original factor or either visible copy to locate its source. Both forms require d ≠ −1.";
  status.textContent=prompt;
  let chosen:number|undefined;
  const marks:SVGElement[]=[];
  function trace(i:number){
    const choice=controls[i]!;
    if(choice.disabled)return;
    player.pause();
    chosen=i;
    paintSelection();
    const {start,end}=products[i]!;
    const source=fields[0]!;
    source.focus({preventScroll:true});
    source.setSelectionRange(start,end);
  }
  const controls=products.map(({label},i)=>button(actions,label,()=>trace(i)));
  function paintSelection(){
    // The common source stands in for a hidden branch. Returning to the
    // split must restore the reader's choice of destination.
    const active=!branched&&chosen!==undefined?0:chosen;
    controls.forEach((control,i)=>{
      control.setAttribute("aria-pressed",String(i===active));
      marks[i]?.toggleAttribute("data-selected",i===active);
    });
    status.textContent=active===undefined?prompt:controls[active]!.textContent+
      " · character "+(products[active]!.start+1)+" in the original equation. Both forms require d ≠ −1.";
  }
  let branched:boolean|undefined;
  const player=playSlot(panel,plan,start,(_p,poses)=>{
    const visible=poses[products[1]!.track]!.opacity>0;
    if(visible===branched)return;
    branched=visible;
    controls[0]!.textContent=visible?products[0]!.label:"Original factor";
    controls[1]!.disabled=!visible;
    paintSelection();
  });
  const material=slide.querySelectorAll<SVGElement>("[data-instance]");
  for(const [i,{track}] of products.entries()){
    const mark=material[track]!;
    if(mark.dataset["instance"]!==plan.tracks[track]!.m.id)throw new LayoutGap("factor","Missing factor instance.");
    mark.setAttribute("data-pickable","");
    mark.onclick=()=>trace(i);
    marks.push(mark);
  }
  return {...player,dispose(){
    player.dispose();
    for(const item of [...marks,...host.querySelectorAll("button")])item.onclick=null;
    host.remove();
  }};
}
