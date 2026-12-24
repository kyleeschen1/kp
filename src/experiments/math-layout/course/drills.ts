import { LayoutGap } from "../layout-values.ts";
import { card,distinction,series } from "./drill-catalog.ts";
import { fresh,variants } from "./fresh.ts";
import { notationView } from "./notation-view.ts";
import { ask } from "./prediction-panel.ts";
import { recall } from "./recall.ts";
import type { Cell } from "./reference.ts";
import { decimal } from "./spring-run.ts";
import "./drills.css";

function print(host:HTMLElement,cell:Cell,focus?:string){
  if(typeof cell==="string"){
    const p=document.createElement("p");p.textContent=cell;host.append(p);
  }else notationView(host,cell.math).focus(focus);
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="drills">
    <div class="controls practice-picker">
      <label>Table <select id="deck"></select></label>
      <label>Row <select id="row"></select></label>
      <label>Task <select id="mode">
        <option value="recall">Recall</option>
        <option value="distinction">Check a claim</option>
        <option value="fresh">New inputs</option>
      </select></label>
      <a id="share">Link to question</a>
    </div>
    <div class="line">
      <p class="note" id="intro"></p><div id="given"></div>
      <section id="task"></section>
      <div id="after" class="controls line" hidden><a id="explain">Read this row in context</a>
        <button id="next">Next row</button></div>
    </div></section>`;
  const q=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const control=(id:string)=>root.querySelector<HTMLSelectElement>("#"+id)!;
  const deck=control("deck"),rows=control("row"),mode=control("mode");
  const params=new URLSearchParams(location.search);
  let reverse=params.get("direction")==="reverse";
  let variant=decimal(params,"case",0,0,variants-1,1);
  for(const s of series())deck.add(new Option(s.title,s.table.id));
  deck.value=params.get("table")??"rules";
  mode.value=params.get("mode")??"recall";
  if(!mode.value)throw new LayoutGap("mode","Choose a practice task.");
  const controller=new AbortController(),signal=controller.signal;
  let stop:()=>void=()=>{};
  function present(focus=false){
    stop();
    const drawn=card(deck.value,rows.value,reverse);
    const {item,page,given}=drawn;
    const state={view:"drills",table:deck.value,row:item.id,mode:mode.value,case:String(variant),
      ...reverse?{direction:"reverse"}:{}};
    q("share").setAttribute("href","?"+new URLSearchParams(state));
    const task=q("task");
    q("intro").textContent=page.intro;
    q("given").replaceChildren();task.replaceChildren();task.className="";
    q("after").hidden=true;
    q("explain").removeAttribute("href");
    function reveal(values?:Record<string,string>){
      q("explain").setAttribute("href",drawn.explanation(values));
      q("after").hidden=false;
    }
    if(mode.value==="recall"){
      const r=recall(item);
      for(const context of given)print(q("given"),context);
      task.innerHTML=`<p class="purpose note"></p><h2></h2><div id="missing"></div>
        <button class="primary" id="show">Reveal answer</button>
        <p id="why" role="status"></p>`;
      task.querySelector(".purpose")!.textContent="Fill the dots · "+page.table.columns[r.column];
      task.querySelector("h2")!.textContent=r.prompt;
      print(q("missing"),r.front,"blank");
      const button=q("show");
      let shown=false;
      button.onclick=()=>{
        if(shown){mode.value="distinction";present(true);return;}
        shown=true;
        q("missing").replaceChildren();
        print(q("missing"),r.answer,r.role);
        q("why").textContent=item.claim;
        button.textContent="Check a claim";
        reveal();
      };
      if(focus)button.focus();
      stop=()=>{button.onclick=null;};
      return;
    }
    const apply=mode.value==="fresh";
    const next=apply?fresh(drawn,variant):undefined;
    const question=next?.item??distinction(drawn,variant);
    // Supply givens, never a completed standard error or a computed output.
    for(const context of given)if(!apply||typeof context==="string")print(q("given"),context);
    if(next?.formula)print(q("given"),{math:next.formula});
    if(!apply&&["dynamics","operations"].includes(deck.value))print(q("given"),item.cells[0]!);
    const prediction=ask(task,question,variant,()=>reveal(next?.values),()=>{
      if(apply)variant=(variant+1)%variants;
      mode.value="fresh";present(true);
    });
    prediction.more.textContent=apply?"Try another example":"Apply it to new inputs";
    stop=prediction.dispose;
    if(focus)prediction.focus();
  }
  function choose(id?:string){
    const group=series(reverse).find(c=>c.table.id===deck.value);
    if(!group)throw new LayoutGap("table","Choose a listed reference.");
    rows.replaceChildren(...group.table.rows.map(row=>new Option(row.name,row.id)));
    rows.value=id??(deck.value==="rules"?"chain":group.table.rows[0]!.id);
    present();
  }
  deck.addEventListener("change",()=>{variant=0;reverse=false;choose();},{signal});
  rows.addEventListener("change",()=>{variant=0;present();},{signal});
  mode.addEventListener("change",()=>present(),{signal});
  q("next").addEventListener("click",()=>{
    rows.selectedIndex=(rows.selectedIndex+1)%rows.length;
    variant=0;present(true);
  },{signal});
  choose(params.get("row")??undefined);
  return {dispose(){controller.abort();stop();}};
}
