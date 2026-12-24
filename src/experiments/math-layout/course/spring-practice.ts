import { number } from "../night/dom.ts";
import { allSteps,checkLesson,objectives,studies,stepFor,suggested,type LessonSource,type Step } from "./lesson.ts";
import { levelFrom,levels,available,type Level } from "./levels.ts";
import { bookFrom } from "./lesson-pages.ts";
import { readBook } from "./lesson-reader.ts";
import { ask } from "./prediction-panel.ts";
import { predict,differentRelease } from "./spring-questions.ts";
import { release } from "./spring-run.ts";

const defaultTest:Record<Level,Step>={observe:"observe",energy:"energy",calculus:"rate",equation:"solution",engineering:"modes"};
function topics(level:Level){
  const ready:Step[]=[...available(levels[level].knows).steps,...studies];
  return allSteps.filter(k=>ready.includes(k));
}

export function practice(host:HTMLElement,input:LessonSource){
  host.innerHTML=`<p class="practice-settings"></p><div id="one-prediction"></div><div class="evidence"></div>`;
  const settings=host.querySelector<HTMLElement>(".practice-settings")!;
  const evidence=host.querySelector<HTMLElement>(".evidence")!;
  let reading:ReturnType<typeof readBook>|undefined,panel:ReturnType<typeof ask>|undefined;
  function dispose(){reading?.dispose();reading=undefined;panel?.dispose();panel=undefined;}
  function show(source:LessonSource,variant:number){
    dispose();evidence.replaceChildren();evidence.className="evidence";
    const checked=checkLesson(source);
    const {release:s}=checked;
    const challenge=predict(checked);
    settings.textContent=`${variant?"New release "+variant:"First release"} · ${number(s.massKg)} kg · ${number(s.rateNPerM)} N/m · Initial position ${number(s.startM)} m · Initial velocity ${number(s.speedMPerS)} m/s`;
    panel=ask(host.querySelector("#one-prediction")!,challenge,variant,()=>{
      const book=bookFrom({...checked,at:challenge.at});
      reading=readBook(evidence,book,checked.steps.indexOf(checked.goal));
    },()=>show({...source,release:differentRelease(s,variant+1)},variant+1));
    if(variant)panel.focus();
  }
  show(input,0);
  return {pause:()=>reading?.pause(),dispose};
}

export function mount(root:HTMLElement){
  const params=new URLSearchParams(location.search);
  let selected=levelFrom(params.get("level"));
  const goal=stepFor(params.get("goal")??defaultTest[selected]);
  const setting=release(params);
  root.innerHTML=`<div class="controls practice-picker panel">
    <label>Background<select id="practice-level"></select></label>
    <label>Goal<select id="practice-goal"></select></label></div><div id="challenge"></div>`;
  const controller=new AbortController(),signal=controller.signal;
  const level=root.querySelector<HTMLSelectElement>("#practice-level")!;
  const target=root.querySelector<HTMLSelectElement>("#practice-goal")!;
  let exercise:ReturnType<typeof practice>|undefined;
  for(const [id,spec] of Object.entries(levels))level.add(new Option(spec.name,id));
  level.value=selected;
  function start(topic:Step){
    exercise?.dispose();
    exercise=practice(root.querySelector("#challenge")!,{...suggested(topic,selected),release:setting});
  }
  function reset(topic:Step){
    target.replaceChildren(...topics(selected).map(id=>new Option(objectives[id],id)));
    target.value=topic;start(topic);
  }
  level.addEventListener("change",()=>{selected=levelFrom(level.value);reset(defaultTest[selected]);},{signal});
  target.addEventListener("change",()=>start(stepFor(target.value)),{signal});
  reset(goal);
  return {pause:()=>exercise?.pause(),dispose(){controller.abort();exercise?.dispose();}};
}
