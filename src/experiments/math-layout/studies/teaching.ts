import {LayoutGap} from "../layout-values.ts";
import {readBook} from "../course/lesson-reader.ts";
import {ask} from "../course/prediction-panel.ts";
import {decoded} from "../course/author-source.ts";
import {levels,skills} from "../course/levels.ts";
import {objectUrl} from "./inventory.ts";
import {describe,lessonLink,localBook,problem} from "./lesson-reading.ts";
import {additions,assumptions,brief,checkResponse,goals,labels,preset,presets,propose,recommend,request,resume,shorter,tasks,
  type Brief,type Route} from "./lesson-request.ts";
import "./teaching.css";

const controls=`<section class="panel" id="choices">
  <div class="controls">
    <label>Goal <select id="goal"></select></label>
    <label>Background <select id="level"></select></label>
  </div>
  <fieldset id="knows"><legend>Assumed skills</legend><div class="controls"></div></fieldset>
  <fieldset id="include"><legend>Optional explanations</legend><div class="controls"></div></fieldset>
  <p id="issue" role="status"></p>
  <h2>Two readings of the same release</h2>
  <div class="pairing" id="plans"></div>
  <p id="assessment"></p>
  <details id="exchange" class="line"><summary>Inspect a request and check a proposed lesson</summary>
    <p>These are local examples. A teacher or model can select and order the listed bindings. The checker supplies the readings and the question.</p>
    <details><summary>Request with available objects and prerequisites</summary><pre id="request"></pre></details>
    <label>Example response<textarea id="source" rows="10" spellcheck="false" maxlength="4096"></textarea></label>
    <div class="controls">
      <button class="primary" id="check">Check response</button>
      <button id="example">Suggested order</button>
      <button id="unsupported">Try a different model of motion</button>
      <button id="wrong">Claim a different skill</button>
    </div>
    <p id="review" role="status"></p>
    <p class="note">The example response is assembled locally from authored steps. No model service is connected. New claims and new kinds of motion require their own evidence.</p>
  </details>
</section>`;
const student=`<div id="reader"></div><div class="controls"><a id="bookmark">Link to this step</a><a id="object">Inspect the object</a></div>
  <section class="line"><h2>Try a prediction</h2><p id="trial"></p><div id="practice"></div></section>`;
const stringify=(object:unknown)=>JSON.stringify(object,null,2);
function studentView(host:HTMLElement,plan:Route,step:string,at:number){
  const book=localBook(plan);
  const first=book.pages.findIndex(page=>page.id===step);
  if(first<0)throw new LayoutGap("step","This step is absent from the checked reading.");
  host.innerHTML=student;
  const mark=host.querySelector<HTMLAnchorElement>("#bookmark")!,object=host.querySelector<HTMLAnchorElement>("#object")!;
  const reader=readBook(host.querySelector("#reader")!,{...book,at},first,(id,tick)=>{
    const row=plan.named.find(s=>s.step===id)!;
    mark.href=lessonLink(plan,id,tick);
    object.href=objectUrl(row.object,row.role);
  });
  let prompt:ReturnType<typeof ask>|undefined;
  function quiz(variant:number,focus=false){
    prompt?.dispose();
    const {release,item}=problem(plan,variant);
    host.querySelector("#trial")!.textContent=describe(release);
    prompt=ask(host.querySelector("#practice")!,item,variant,()=>reader.pause(),()=>quiz(variant+1,true));
    if(focus)prompt.focus();
  }
  quiz(0);
  return {pause:reader.pause,dispose(){reader.dispose();prompt?.dispose();}};
}

function teacher(host:HTMLElement){
  host.innerHTML=controls+"<section id='preview'></section>";
  const get=(id:string)=>host.querySelector<HTMLElement>("#"+id)!;
  const goal=host.querySelector<HTMLSelectElement>("#goal")!,level=host.querySelector<HTMLSelectElement>("#level")!;
  const draft=host.querySelector("textarea")!;
  const initial=preset("engineering");
  let last=recommend(initial),mounted:ReturnType<typeof studentView>|undefined;
  let previews=new AbortController();
  const controller=new AbortController(),{signal}=controller;
  goals.forEach(k=>goal.add(new Option(tasks[k].goal,k)));
  presets.forEach(k=>level.add(new Option(levels[k].name,k)));
  level.add(new Option("Custom","custom"));level.value="engineering";goal.value=initial.goal;
  function fields<K extends string>(place:string,ids:readonly K[],name:(id:K)=>string){
    const container=get(place).querySelector(".controls")!;
    return ids.map(id=>{
      const label=container.appendChild(document.createElement("label"));
      const field=label.appendChild(document.createElement("input"));
      field.type="checkbox";field.value=id;
      label.append(" "+name(id));
      return field;
    });
  }
  const known=fields("knows",assumptions,k=>skills[k]),use=fields("include",additions,k=>labels[k]);
  const chosen=(boxes:HTMLInputElement[])=>boxes.filter(i=>i.checked).map(i=>i.value);
  const input=()=>brief({goal:goal.value,knows:chosen(known),include:chosen(use)});
  function fill(value:Brief){
    known.forEach(i=>i.checked=value.knows.some(k=>i.value===k));
    use.forEach(i=>i.checked=value.include.some(k=>i.value===k));
  }
  function render(route:Route){
    last=route;
    get("issue").textContent="";
    get("assessment").textContent="Assessed skill · "+route.task.tests+
      " A correct answer alone cannot demonstrate calculus or vector skills.";
    previews.abort();
    previews=new AbortController();
    const plans=get("plans");plans.replaceChildren();
    const views=[shorter(route.brief),route];
    const buttons=views.map((v,i)=>{
      const section=plans.appendChild(document.createElement("section"));
      const name=i?"Selected explanations":"Core reading";
      section.appendChild(document.createElement("h3")).textContent=name;
      const list=section.appendChild(document.createElement("ol"));
      for(const row of v.named){
        const line=list.appendChild(document.createElement("li"));
        const link=line.appendChild(document.createElement("a"));
        link.href=objectUrl(row.object,row.role);link.textContent=row.name;
        line.append(" · "+(row.use==="reuse"?"reuse":"adapted here"));
      }
      const actions=section.appendChild(document.createElement("div"));actions.className="controls";
      const preview=actions.appendChild(document.createElement("button"));
      preview.textContent="Preview";preview.setAttribute("aria-label","Preview "+name.toLowerCase());
      const link=actions.appendChild(document.createElement("a"));
      link.textContent="Open as a student";link.href=lessonLink(v,"observe",v.lesson.at);
      preview.addEventListener("click",()=>show(i),{signal:previews.signal});
      return preview;
    });
    function show(i:number){
      mounted?.dispose();
      const v=views[i]!;
      buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
      const focus=v.named.find(row=>row.use==="adapt"||row.step==="rate")??v.named.find(row=>row.step===v.brief.goal)!;
      mounted=studentView(get("preview"),v,focus.step,v.lesson.at);
    }
    show(1);
  }
  function reject(path:string,reason:string){
    const message=path+" · "+reason+" Kept the checked reading for “"+last.task.goal+"”.";
    get("issue").textContent=message;
    get("review").textContent=message;
    get("review").dataset["state"]="unsupported";
    draft.setAttribute("aria-invalid","true");
  }
  function check(){
    const proposal=checkResponse(input(),draft.value);
    if(proposal.kind==="unsupported")return reject(proposal.path,proposal.reason);
    const route=proposal.route;
    render(route);
    const adapted=route.named.filter(i=>i.use==="adapt");
    get("review").textContent="Checked · "+(route.named.length-adapted.length)+" reused · "+adapted.length+
      " adapted here. The question checks "+route.task.assess+".";
    get("review").dataset["state"]="checked";
    draft.removeAttribute("aria-invalid");
  }
  function reset(){
    const b=input();
    get("request").textContent=stringify(request(b));
    draft.value=stringify(propose(b));
    check();
  }
  fill(initial);reset();
  level.addEventListener("change",()=>{
    const key=presets.find(k=>k===level.value);
    if(key)fill(preset(key));
    reset();
  },{signal});
  goal.addEventListener("change",reset,{signal});
  for(const box of [...known,...use])box.addEventListener("change",()=>{
    level.value="custom";reset();
  },{signal});
  draft.addEventListener("input",()=>{
    draft.removeAttribute("aria-invalid");
    get("review").dataset["state"]="draft";
    get("review").textContent="Check this edit to update the reading.";
  },{signal});
  get("check").addEventListener("click",check,{signal});
  get("example").addEventListener("click",reset,{signal});
  get("unsupported").addEventListener("click",()=>{
    const s=propose(input());
    draft.value=stringify({...s,steps:[...s.steps.slice(0,-1),{...s.steps.at(-1),object:"spring.damped"}]});check();
  },{signal});
  get("wrong").addEventListener("click",()=>{
    draft.value=stringify({...propose(input()),assessment:"vector-fluency"});check();
  },{signal});
  return {pause(){mounted?.pause();},dispose(){mounted?.dispose();previews.abort();controller.abort();host.replaceChildren();}};
}

export function mount(root:HTMLElement){
  const params=new URLSearchParams(location.search);
  root.className="teaching";
  if(!params.has("read"))return teacher(root);
  if(params.get("read")!=="student")throw new LayoutGap("read","Open a listed local reading.");
  let reader:ReturnType<typeof studentView>|undefined;
  // Two different checked books can share a path, clock and step. Moving
  // between those fragments does not reload the document.
  function restore(){
    reader?.dispose();
    reader=undefined;
    root.removeAttribute("role");
    try{
      const plan=resume(decoded(location.hash));
      const raw=params.get("at")??String(plan.lesson.at);
      if(!/^\d{1,4}$/.test(raw)||Number(raw)>1000)throw new LayoutGap("at","Use a position from 0 to 1000.");
      reader=studentView(root,plan,params.get("step")??"observe",Number(raw));
    }catch(error){
      if(!(error instanceof LayoutGap))throw error;
      root.setAttribute("role","alert");
      root.textContent=error.path+" · "+error.message;
    }
  }
  restore();
  window.addEventListener("hashchange",restore);
  return {pause(){reader?.pause();},dispose(){
    window.removeEventListener("hashchange",restore);
    reader?.dispose();
  }};
}
