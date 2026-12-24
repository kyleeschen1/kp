import {notationView} from "../course/notation-view.ts";
import {challenge,check,modes,names,type Mode} from "./rule-cards.ts";
import {keyFormula,type Match} from "./rule-match.ts";

export function practice(item:Match,initial:Mode,back:()=>void){
  const pane=document.createElement("section");
  pane.className="questions panel";
  pane.innerHTML=`<div class="controls" id="modes"></div>
    <div id="given"></div><h2 id="question"></h2>
    <div id="front"></div><form autocomplete="off">
    <div class="controls" id="inputs"></div>
    <div class="controls"><button class="primary">Check</button>
    <button id="show" type="button">Reveal answer</button>
    <button id="return" type="button">Return to the table</button></div>
    </form><p role="status"></p><div id="solution"></div>`;
  const get=(key:string)=>pane.querySelector<HTMLElement>("#"+key)!;
  const message=pane.querySelector("p")!;
  const form=pane.querySelector("form")!;
  const show=pane.querySelector<HTMLButtonElement>("#show")!;
  const controls=modes.map(mode=>{
    const b=get("modes").appendChild(document.createElement("button"));
    b.textContent=names[mode];b.onclick=()=>open(mode,true);return b;
  });
  get("return").onclick=back;
  function open(mode:Mode,focus=false){
    const card=challenge(item,mode);
    controls.forEach((b,i)=>b.setAttribute("aria-pressed",String(modes[i]===mode)));
    get("question").textContent=card.prompt;
    for(const key of ["given","front","solution","inputs"])get(key).replaceChildren();
    notationView(get("given"),keyFormula);
    if(mode==="transfer")get("given").append("Here R is a primitive of 1/q.");
    notationView(get("front"),card.formula);
    const inputs=card.labels.map(label=>{
      const host=get("inputs").appendChild(document.createElement("label"));
      host.textContent=label+" ";
      const field=host.appendChild(document.createElement("input"));
      field.type="text";field.maxLength=16;field.autocomplete="off";field.spellcheck=false;
      return field;
    });
    const reset=()=>{
      message.textContent="";show.disabled=false;
      get("solution").replaceChildren();
      inputs.forEach(i=>i.removeAttribute("aria-invalid"));
    };
    reset();
    function answer(result:string){
      show.disabled=true;
      message.textContent=result;
      get("solution").replaceChildren();
      notationView(get("solution"),card.answer);
      get("solution").append(card.labels.map((key,i)=>key+" = "+card.values[i]).join(" · "));
    }
    inputs.forEach(i=>i.oninput=reset);
    form.onsubmit=e=>{
      e.preventDefault();
      const result=check(card,inputs.map(i=>i.value));
      reset();
      if(result.kind==="correct")return answer(result.message);
      const field=inputs[result.index]!;
      field.setAttribute("aria-invalid","true");field.focus();
      message.textContent=result.message;
    };
    show.onclick=()=>answer(card.reason);
    if(focus)inputs[0]!.focus();
  }
  open(initial);
  return pane;
}
