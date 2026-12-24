import { shelfUrl } from "./catalog.ts";
import { tex,type Notation } from "../cases.ts";
import { LayoutGap } from "../layout-values.ts";
import { drawBox } from "../face/paint.ts";
import { mathML } from "../face/reading.ts";
import { typeset } from "../face/typeset.ts";
import { examples,inspect,type Convention } from "../latex/macros.ts";
import { addressOf,sourceText } from "../latex/projection.ts";
import "./macros.css";

function convention(value:string):Convention{
  if(value==="factor"||value==="sin"||value==="open")return value;
  throw new LayoutGap("f","Choose one of the declarations for f.");
}
function show(notation:Notation){
  const wrap=document.createElement("div");
  wrap.className="formula math-scroll";
  const box=typeset(notation);
  const draw=drawBox(wrap,box,tex(notation));
  draw.view.setAttribute("aria-hidden","true");
  const reader=document.createElement("div");
  reader.className="math-reader";
  reader.innerHTML=mathML(notation);
  wrap.append(reader);
  return {wrap,box,...draw};
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="inspect panel">
    <div class="controls">
      <select id="example" aria-label="Example"></select>
      <label>Meaning of f <select id="declare"><option value="open">Undeclared</option>
        <option value="factor">Scalar</option><option value="sin">Sine function</option></select></label>
      <a id="restore">Link to this reading</a>
    </div>
    <form><label for="writing">LaTeX</label>
      <textarea rows="2" id="writing" spellcheck="false" maxlength="1024"></textarea>
      <button class="primary">Read</button></form>
    <p role="status" id="report"></p>
    <div id="editions" class="pairing">
      <section><h2>From the source</h2><div id="imported"></div><p id="meaning"></p></section>
      <section><h2 id="other"></h2><div id="direct"></div><p id="comparison"></p></section>
    </div>
    <div class="line">
      <div id="parts" class="controls"></div>
      <p id="role" aria-live="polite"></p><p id="origin" class="note"></p><a class="note" id="entry" hidden>Open the definition and its uses</a>
      <p id="notes"></p>
    </div>
    <details class="line"><summary>Expanded LaTeX and operations</summary>
      <pre id="expanded"></pre><ol id="ops"></ol>
    </details>
    <details class="line"><summary>Available declarations</summary>
      <p>Use \\elastic{k}{x} or \\kinetic{m}{v} for a spring and a mass. U and K name these same terms.
        The spelling s also means x. A is a 2 × 3 matrix and a superscript T on a matrix means transpose.
        Parentheses after an undeclared name leave a choice. Write * to require a product.</p>
      <a href="?view=spring&level=energy&at=98">See the mass move</a>
    </details>
  </section>`;
  const at=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const selector=(id:string)=>root.querySelector<HTMLSelectElement>("#"+id)!;
  const params=new URLSearchParams(location.search),controller=new AbortController(),signal=controller.signal;
  const choice=selector("example"),decl=selector("declare"),writing=root.querySelector("textarea")!;
  for(const [id,label] of examples)choice.add(new Option(label,id));
  choice.add(new Option("Own source","own"));
  choice.value=params.get("case")??"energy";
  decl.value=convention(params.get("f")??"open");
  function example(){
    const source=examples.find(e=>e[0]===choice.value)?.[2];
    if(!source)throw new LayoutGap("case","Choose an example or provide the writing.");
    writing.value=source;
  }
  const edit=params.get("source");
  if(edit!==null){choice.value="own";writing.value=edit;}else example();
  let selectPart:(i:number,focus?:boolean)=>void=()=>{};
  let clickInk:(el:Element)=>void=()=>{};
  function read(initial=false){
    const source=writing.value;
    function repair(start:number,end:number,message:string){
      writing.setAttribute("aria-invalid","true");
      at("report").textContent="At character "+(start+1)+" · "+message+
        (at("imported").childElementCount?" Kept the last reading.":"");
      writing.focus();writing.setSelectionRange(start,end);
    }
    const r=inspect(source,convention(decl.value));
    if(r.kind==="repair")return repair(r.start,r.end,r.message);
    try{
      const result=show(r.notation),direct=r.direct?show(r.direct.notation):undefined;
      writing.removeAttribute("aria-invalid");
      at("report").textContent="";
      at("imported").replaceChildren(result.wrap);
      at("meaning").textContent=r.label;
      at("other").textContent=direct?"Built directly":r.ambiguous?"Which operation?":"What to notice";
      at("direct").replaceChildren(...direct?[direct.wrap]:[]);
      at("comparison").textContent=r.direct?r.direct.label+" · "+r.direct.id+
        ". The scalar expressions match exactly.":r.notes.join(" ")||"Open the operation list below to see how this expression is assembled.";
      at("expanded").textContent=tex(r.notation);
      at("ops").replaceChildren(...r.parts.map(text=>{
        const item=document.createElement("li");item.textContent=text;return item;
      }));
      at("notes").textContent=direct?r.notes.join(" "):"";
      const buttons=r.links.map((link,i)=>{
        const b=document.createElement("button");
        b.textContent=link.label;
        b.title=link.detail;
        b.setAttribute("aria-label",link.label+" at character "+(link.at.start+1));
        b.dataset["index"]=String(i);
        return b;
      });
      at("parts").replaceChildren(...buttons);
      const url=new URLSearchParams({view:"macros",f:decl.value});
      if(choice.value==="own")url.set("source",source);else url.set("case",choice.value);
      selectPart=(i,focus=false)=>{
        const link=r.links[i];
        at("entry").hidden=true;
        if(link){
          const {at:span,object,detail}=link;
          const related=r.links.filter(l=>l.object===object).map(l=>addressOf(l.at));
          buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
          result.paths.forEach((path,j)=>{
            const roles=result.box.marks[j]!.roles;
            path.classList.toggle("selected",roles.includes(addressOf(span)));
            path.classList.toggle("related",roles.some(role=>related.includes(role)));
          });
          direct?.paths.forEach((path,j)=>path.classList.toggle("selected",direct.box.marks[j]!.roles.includes(object)));
          at("role").textContent=sourceText(source,span)+" · "+detail;
          at("origin").textContent=object+(span.end===span.start+1?" · Character "+span.end:" · Characters "+(span.start+1)+"–"+span.end)+" · "+
            related.length+(related.length===1?" occurrence":" occurrences");
          if(object.startsWith("spring.")){
            at("entry").hidden=false;
            at("entry").setAttribute("href",shelfUrl(object));
          }
          url.set("part",String(i));
          if(focus&&source===writing.value)writing.setSelectionRange(span.start,span.end);
        }else{
          at("role").textContent="There are no named quantities in this expression.";
          at("origin").textContent="";
        }
        at("restore").setAttribute("href","?"+url);
      };
      clickInk=el=>{
        const built=direct?.wrap.contains(el);
        const mark=(built?direct:result)?.box.marks.find(m=>m.id===el.getAttribute("data-address"));
        if(!mark)return;
        for(const role of mark.roles){
          const i=r.links.findIndex(item=>(built?item.object:addressOf(item.at))===role);
          if(i!==-1){selectPart(i,true);break;}
        }
      };
      const selected=initial?Number(params.get("part")):0;
      selectPart(r.links[selected]?selected:0);
    }catch(error){
      if(!(error instanceof LayoutGap))throw error;
      repair(0,source.length,error.message);
    }
  }
  root.querySelector("form")!.addEventListener("submit",e=>{e.preventDefault();read();},{signal});
  choice.addEventListener("change",()=>{if(choice.value!=="own"){example();read();}},{signal});
  decl.addEventListener("change",()=>read(),{signal});
  writing.addEventListener("input",()=>{
    choice.value="own";at("report").textContent="Draft changed. Read to update the expression.";
  },{signal});
  at("parts").addEventListener("click",e=>{
    if(e.target instanceof HTMLButtonElement)selectPart(Number(e.target.dataset["index"]),true);
  },{signal});
  at("editions").addEventListener("click",e=>{if(e.target instanceof Element)clickInk(e.target);},{signal});
  read(true);
  return {dispose(){controller.abort();}};
}
