import { LayoutGap } from "../layout-values.ts";
import { names,variants } from "./chain-example.ts";
import { readSubstitution } from "./substitution-reader.ts";
import { background,compareCost,decodeSequence,parseSequence,sequenceLink,trial,type Sequence } from "./substitution-source.ts";
import "./share.css";
import "./author-trial.css";

function teacher(root:HTMLElement,initial:Sequence){
  root.innerHTML=`<section class="exchange second-source">
    <div class="pairing">
      <section>
        <h2><label for="source">Lesson source</label></h2>
        <textarea id="source" spellcheck="false" rows="9"></textarea>
        <div class="controls"><button class="primary" id="apply">Check and preview</button>
          <button id="restore">Restore last valid</button>
          <a id="read">Open student lesson</a></div>
        <p role="status" id="parse-status"></p>
      </section>
      <section>
        <h2>Choose a starting point</h2>
        <p>Keep a review step for a familiar rule or leave it out. Assume students already know what a derivative and an antiderivative mean.</p>
        <div class="controls">
          <label>Familiar rules <select id="knows"><option value="0">None of the three</option>
            <option value="2">Power and sine</option><option value="3">Also the chain rule</option></select></label>
          <label>Inside <select id="symbol"></select></label>
          <label>Factor <select id="factor"></select></label>
          <button id="suggest">Load suggested sequence</button>
        </div>
        <p class="note" id="size"></p>
        <details><summary>What needed new writing?</summary>
          <p>Compare the <a href="?view=share">spring source</a>. Both versions check order and share choices in a link. The spring chooses one of five backgrounds. Here a teacher can name individual familiar rules and choose a substitution letter.</p>
          <p>Both use prepared explanations. This lesson reuses the reference rules and their animations. The factor question, its feedback and the derivative check needed new writing. A new integrand still needs a checked worked example.</p>
          <p>In the source, “at” gives the starting position in the substitution, from 0 to 1000. The short names describe the steps. Load the full sequence to see all six.</p>
        </details>
      </section>
    </div>
    <div id="example" class="line"></div>
  </section>`;
  const q=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const control=(id:string)=>root.querySelector<HTMLSelectElement>("#"+id)!;
  const source=root.querySelector("textarea")!,symbol=control("symbol"),factor=control("factor"),knows=control("knows");
  const controller=new AbortController(),signal=controller.signal;
  for(const name of names)symbol.add(new Option(name,name));
  for(const [id,label] of variants)factor.add(new Option(label,id));
  let accepted=initial,reader:ReturnType<typeof readSubstitution>|undefined;
  function render(plan:Sequence){
    reader?.dispose();
    reader=readSubstitution(q("example"),plan);
    accepted=plan;
    const {current,spring}=compareCost(plan);
    source.value="{\n"+Object.entries(plan).map(([k,v])=>"  "+JSON.stringify(k)+": "+JSON.stringify(v)).join(",\n")+"\n}";
    symbol.value=plan.symbol;factor.value=plan.factor;
    const familiar=[0,2,3].find(n=>plan.knows.length===n&&background.slice(0,n).every(k=>plan.knows.includes(k)));
    for(const option of [...knows.options])if(option.value==="custom")option.remove();
    if(familiar===undefined)knows.add(new Option("Current custom set","custom"));
    knows.value=familiar===undefined?"custom":String(familiar);
    q("read").setAttribute("href",sequenceLink(plan,true));
    source.setAttribute("aria-invalid","false");
    q("parse-status").textContent="Valid. The student link and preview use these choices.";
    q("size").textContent=`This lesson · ${current.steps} steps in ${current.bytes} bytes of compact JSON. The spring drive lesson uses ${spring.steps} steps in ${spring.bytes} bytes. Both need the reader and a library of examples.`;
  }
  render(initial);
  q("apply").addEventListener("click",()=>{
    try {render(parseSequence(source.value));}
    catch(error){
      if(!(error instanceof LayoutGap))throw error;
      reader?.pause();
      source.setAttribute("aria-invalid","true");
      q("parse-status").textContent=error.path+" · "+error.message+" The last valid preview remains available.";
    }
  },{signal});
  source.addEventListener("input",()=>{
    source.removeAttribute("aria-invalid");
    q("parse-status").textContent="Draft changed. Check the source to update the preview and the student link.";
  },{signal});
  q("restore").addEventListener("click",()=>render(accepted),{signal});
  q("suggest").addEventListener("click",()=>{
    const known=knows.value==="custom"?accepted.knows:background.slice(0,Number(knows.value));
    const letter=names.find(v=>v===symbol.value)!;
    const type=variants.find(v=>v[0]===factor.value)![0];
    render(trial(known,letter,type));
  },{signal});
  return {pause(){reader?.pause();},dispose(){controller.abort();reader?.dispose();}};
}

export function mount(root:HTMLElement){
  const plan=location.hash?decodeSequence(location.hash):trial();
  const route=new URLSearchParams(location.search).get("read");
  if(route===null)return teacher(root,plan);
  if(route!=="student")throw new LayoutGap("read","Use a student link from the teacher view.");
  const title="Which part of the integral matches?";
  document.querySelector("h1")!.textContent=title;
  document.title=title+" · Kinetic Press";
  document.querySelector(".lead")!.textContent="Look for a function inside another function. Track its derivative through the substitution.";
  const reader=readSubstitution(root,plan);
  const link=document.createElement("a");link.className="edit-trial";
  link.textContent="Inspect the source";link.href=sequenceLink(plan,false);
  root.append(link);
  return reader;
}
