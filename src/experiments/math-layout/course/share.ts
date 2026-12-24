import { LayoutGap } from "../layout-values.ts";
import { checkLesson,suggested,type LessonSource } from "./lesson.ts";
import { bookFrom } from "./lesson-pages.ts";
import { fromFragment,packetLink,parseSource } from "./lesson-packet.ts";
import { readBook } from "./lesson-reader.ts";
import { predict } from "./spring-questions.ts";
import { practice } from "./spring-practice.ts";
import "./share.css";

function student(root:HTMLElement,source:LessonSource,task:"read"|"practice"){
  const book=bookFrom(source);
  document.querySelector("h1")!.textContent=task==="read"?"A spring on a track":"Make a prediction";
  document.querySelector(".lead")!.textContent=task==="read"?
    "Change the step while keeping the same time, or open an experiment to change the release.":
    "Choose an answer before opening the explanation.";
  document.title=book.title+" · Kinetic Press";
  const nav=document.createElement("div");
  nav.className="controls study-tools";
  const toggle=document.createElement("a");
  toggle.href=packetLink(source,task==="read"?"practice":"read");
  toggle.textContent=task==="read"?"Try a prediction":"Read the lesson";
  const edit=document.createElement("a");
  edit.href=packetLink(source,"share");edit.textContent="Inspect the source";
  nav.append(toggle,edit);
  const host=document.createElement("div");root.append(nav,host);
  return task==="read"?readBook(host,book):practice(host,source);
}

function exchange(root:HTMLElement,initial:LessonSource){
  let accepted=checkLesson(initial),reading:ReturnType<typeof readBook>|undefined;
  const controller=new AbortController(),signal=controller.signal;
  root.innerHTML=`<div class="exchange">
    <div class="pairing">
      <section>
        <h2><label for="source">Lesson source</label></h2>
        <textarea spellcheck="false" id="source" rows="12"></textarea>
        <div class="controls"><button id="apply" class="primary">Check and preview</button>
          <button id="restore">Restore last valid</button>
          <a id="edit">Edit the sequence</a></div>
        <p role="status" id="parse-status"></p>
      </section>
      <section>
        <h2>What the source controls</h2>
        <p id="path"></p><ol id="provenance"></ol>
        <p id="practice-path"></p>
        <div class="controls" id="destinations"><a id="read">Open student lesson</a><a id="practice">Open prediction</a></div>
        <p class="note" id="size"></p>
      </section>
    </div>
    <div id="example"></div>
  </div>`;
  const at=(q:string)=>root.querySelector<HTMLElement>(q)!;
  const source=root.querySelector("textarea")!,status=at("#parse-status");
  function show(plan:LessonSource){
    const book=bookFrom(plan);
    const challenge=predict(plan);
    reading?.dispose();
    reading=readBook(at("#example"),book);
    accepted=plan;
    source.value="{\n"+Object.entries(plan).map(([field,value])=>
      "  "+JSON.stringify(field)+": "+JSON.stringify(value)).join(",\n")+"\n}";
    source.setAttribute("aria-invalid","false");
    status.textContent="Valid. Both links use the preview below.";
    at("#path").textContent=`Goal “${book.title}” · ${plan.level} background · Opens at ${plan.at*book.horizon/1000} s.`;
    at("#provenance").replaceChildren(...book.pages.map((page,i)=>{
      const line=document.createElement("li");
      const study=document.createElement("a");
      const link=new URLSearchParams(page.link);link.set("at",String(plan.at));
      study.href="?"+link;study.textContent=page.label;
      line.append(`steps[${i}] · ${page.id} → ${link.get("view")} · `,study);
      return line;
    }));
    at("#practice-path").textContent=`Prediction from ${plan.goal} and the release · ${challenge.tests}`;
    for(const key of ["read","practice"] as const)at("#"+key).setAttribute("href",packetLink(plan,key));
    at("#edit").setAttribute("href",packetLink(plan,"lesson"));
    const bytes=new TextEncoder().encode(JSON.stringify(plan)).byteLength;
    at("#size").textContent=`${bytes} bytes of JSON. Copy either link to keep the lesson in its URL. The links require this reader.`;
  }
  show(accepted);
  source.addEventListener("input",()=>{
    status.textContent="Draft changed. The links and preview still use the last valid lesson.";
    source.removeAttribute("aria-invalid");
  },{signal});
  at("#apply").addEventListener("click",()=>{
    try {show(parseSource(source.value));}
    catch(error){
      if(!(error instanceof LayoutGap))throw error;
      reading?.pause();source.setAttribute("aria-invalid","true");
      status.textContent=error.path+" · "+error.message+" The last valid lesson remains available.";
    }
  },{signal});
  at("#restore").addEventListener("click",()=>show(accepted),{signal});
  return {pause:()=>reading?.pause(),dispose(){controller.abort();reading?.dispose();}};
}

export function mount(root:HTMLElement){
  const params=new URLSearchParams(location.search);
  const task=params.get("read");
  if(task==="read"||task==="practice")return student(root,fromFragment(location.hash),task);
  if(task!==null)throw new LayoutGap("read","Choose read or practice.");
  return exchange(root,location.hash?fromFragment(location.hash):suggested("drive","equation"));
}
