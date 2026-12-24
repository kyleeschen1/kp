import { LayoutGap } from "../layout-values.ts";
import { levelFrom,levels,skills } from "./levels.ts";
import { allSteps,cards,checkLesson,objectives,required,shift,stepFor,suggested,type LessonSource,type Step } from "./lesson.ts";
import { fromFragment,packetLink } from "./lesson-packet.ts";
import { bookFrom } from "./lesson-pages.ts";
import { readBook } from "./lesson-reader.ts";
import "./compose.css";

function move(steps:readonly Step[],id:Step,action:string) {
  if(action==="remove")return steps.filter(s=>s!==id);
  if(action==="up"||action==="down")return shift(steps,id,action==="up"?-1:1);
  throw new LayoutGap("sequence","Choose a move or removal.");
}

export function composer(host:HTMLElement,initial:LessonSource,onChecked?:(source:LessonSource)=>void){
  let plan=checkLesson(initial),reading:ReturnType<typeof readBook>|undefined;
  const controller=new AbortController(),signal=controller.signal;
  host.className="teacher";
  host.innerHTML=`<div class="controls">
      <label>Goal <select id="goal"></select></label>
      <label>Background <select id="background"></select></label>
      <button id="shortest">Use required steps</button>
    </div>
    <p class="note" id="assumed"></p>
    <ol id="order"></ol>
    <div class="controls">
      <select aria-label="Additional explanation" id="extra"></select>
      <button id="include">Add step</button><button id="undo-invalid">Restore valid lesson</button>
      <a id="source-link" class="note">Source and student links</a>
    </div>
    <p role="status" id="check"></p>
    <div id="preview"></div>`;
  const at=(q:string)=>host.querySelector<HTMLElement>(q)!;
  const goal=host.querySelector<HTMLSelectElement>("#goal")!;
  const level=host.querySelector<HTMLSelectElement>("#background")!;
  const extra=host.querySelector<HTMLSelectElement>("#extra")!;
  const order=at("#order"),check=at("#check");
  const restore=host.querySelector<HTMLButtonElement>("#undo-invalid")!;
  for(const id of allSteps)goal.add(new Option(objectives[id],id));
  for(const [id,spec] of Object.entries(levels))level.add(new Option(spec.name,id));

  function sequence(source:LessonSource){
    goal.value=source.goal;level.value=source.level;
    at("#assumed").textContent="Assumes "+levels[source.level].knows.map(k=>skills[k]).join(", ")+".";
    const must=required(source.goal,source.level);
    order.replaceChildren(...source.steps.map((id,i)=>{
      const line=document.createElement("li");
      line.dataset["item"]=id;
      const name=cards[id].name;
      const title=document.createElement("span");title.textContent=(i+1)+". "+name;
      const tag=document.createElement("span");tag.className="note";
      tag.textContent=id===source.goal?"Goal":must.includes(id)?"Required":"Optional";
      const team=document.createElement("div");team.className="controls";
      for(const [action,label] of [["up","↑"],["down","↓"],["remove","Remove"]] as const){
        const b=document.createElement("button");b.type="button";
        b.textContent=label;b.dataset["action"]=action;
        b.setAttribute("aria-label",action==="remove"?"Remove "+name:`Move ${name} ${action}`);
        b.disabled=action==="up"&&i===0||action==="down"&&i===source.steps.length-1;
        team.append(b);
      }
      line.append(title,tag,team);
      return line;
    }));
    const unused=allSteps.filter(id=>!source.steps.includes(id));
    extra.replaceChildren(...unused.map(id=>new Option(cards[id].name,id)));
    extra.disabled=!unused.length;
    host.querySelector<HTMLButtonElement>("#include")!.disabled=!unused.length;
  }
  let draft=plan;
  function present(next:LessonSource,focus?:Step) {
    draft=next;
    sequence(next);
    try {
      const checked=checkLesson(next);
      const book=bookFrom(checked);
      reading?.dispose();
      const first=focus?Math.max(0,next.steps.indexOf(focus)):0;
      reading=readBook(at("#preview"),book,first);
      plan=checked;
      at("#source-link").setAttribute("href",packetLink(plan,"share"));
      check.textContent=checked.steps.length+(checked.steps.length===1?" step":" steps")+" · All prerequisites are present. Preview the sequence below.";
      check.dataset["state"]="valid";restore.hidden=true;
      onChecked?.(plan);
    } catch(error) {
      if(!(error instanceof LayoutGap))throw error;
      reading?.pause();
      check.textContent=error.message+" The preview keeps your last valid lesson.";
      check.dataset["state"]="repair";restore.hidden=false;
    }
  }
  order.addEventListener("click",event=>{
    const b=event.target;
    if(!(b instanceof HTMLButtonElement)||!b.dataset["action"])return;
    const id=stepFor(b.closest("li")!.dataset["item"]!),action=b.dataset["action"];
    const steps=move(draft.steps,id,action);
    present({...draft,steps},action==="remove"?undefined:id);
    const destination=order.querySelector<HTMLButtonElement>(`[data-item="${id}"] [data-action="${action}"]:enabled`);
    (destination??(restore.hidden?extra:restore)).focus({preventScroll:true});
  },{signal});
  function recommend(){
    const goalId=stepFor(goal.value),levelId=levelFrom(level.value);
    present({...draft,goal:goalId,level:levelId,steps:required(goalId,levelId)});
  }
  at("#shortest").addEventListener("click",recommend,{signal});
  goal.addEventListener("change",recommend,{signal});
  level.addEventListener("change",()=>present({...draft,level:levelFrom(level.value)}),{signal});
  at("#include").addEventListener("click",()=>{
    const id=stepFor(extra.value);
    present({...draft,steps:[...draft.steps,id]},id);
  },{signal});
  restore.addEventListener("click",()=>present(plan),{signal});
  present(initial);
  return {pause(){reading?.pause();},dispose(){controller.abort();reading?.dispose();},
    source:()=>plan,load:(next:LessonSource)=>present(checkLesson(next))};
}

export function mount(root:HTMLElement) {
  const search=new URLSearchParams(location.search);
  const initial=location.hash?fromFragment(location.hash):suggested(stepFor(search.get("goal")??"solution"),levelFrom(search.get("level")??"equation"));
  const host=document.createElement("div");root.append(host);
  return composer(host,initial);
}
