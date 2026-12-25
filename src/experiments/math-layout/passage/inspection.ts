import {createKpReaderSemanticFocusService} from "../../../reader/runtime/semantic-focus.ts";
import {paintMark} from "../face/paint.ts";
import {extent} from "../face/box.ts";
import {svg,button} from "../night/dom.ts";
import {patterns} from "../course/composition.ts";
import {written} from "./page.ts";
import type {Visits} from "./visits.ts";
import type {workingPlan} from "./working.ts";
import {syntaxModel,pickHere,type Scene,type Choice,type Surface,type Address} from "./syntax.ts";
import {explain} from "./explanation.ts";
import {LayoutGap} from "../layout-values.ts";
import "./inspection.css";

type Model=ReturnType<typeof syntaxModel>;
function drawing(host:HTMLElement,scene:Scene){
  // The working copy can rise above both endpoints. A reading inside
  // a dialog needs its actual envelope to keep it clear of the title.
  const b=extent(scene.entries.map(e=>e.mark));
  const width=b.right-b.left+.28;
  const view=svg(host,"svg",{"aria-hidden":"true",viewBox:`${b.left-.14} ${b.top-.14} ${width} ${b.bottom-b.top+.28}`});
  view.style.width=width+"em";
  const paths=scene.entries.map(e=>{
    const path=paintMark(view,e.mark);
    path.style.opacity=String(e.alpha);
    return path;
  });
  const service=createKpReaderSemanticFocusService(scene.letters.map(c=>c.key));
  service.subscribe(({objectRefs})=>paths.forEach((path,i)=>{
    path.classList.toggle("chosen",objectRefs.includes(scene.letters[i]!.key));
  }));
  return {view,service};
}
function pick(scene:Scene,v:SVGSVGElement,e:MouseEvent){
  // The event needs only the outer frame. The prepared math owns every
  // hit box, including negative bearings and partially traveling glyphs.
  // CSS perspective changes the projected size. Raised surfaces stay
  // parallel to the page, so their visible viewport gives the exact inverse.
  if(v.parentElement?.classList.contains("flight")){
    const r=v.getBoundingClientRect(),b=v.viewBox.baseVal;
    return pickHere(scene,b.x+(e.clientX-r.left)*b.width/r.width,b.y+(e.clientY-r.top)*b.height/r.height);
  }
  const matrix=v.getScreenCTM();
  if(!matrix)return {kind:"miss"} as const;
  const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
  return pickHere(scene,point.x,point.y);
}

function sourceVisit(stack:Visits,model:Model,choice:Choice,trigger:HTMLElement){
  model.origin(choice);
  const call=choice.site>=0;
  const def=choice.source==="definition.g"?"g":"f";
  stack.enter("source",call?"One input supplies both places":"Where "+def+" is defined","The selected symbol",trigger,body=>{
    body.dataset["origin"]=choice.source;
    const source=model.read({sheet:call?0:def});
    const {service}=drawing(body.appendChild(document.createElement("figure")),source);
    service.set("story",source.letters.filter(c=>call?c.site===0:c.symbol===def).map(c=>c.key));
    body.appendChild(document.createElement("p")).textContent=call?
      "Read this as f of g of x. Only one g(x) appears here. It supplies the input wherever the rule for f uses t.":
      def==="g"?"Read g of t as t plus one.":"Read f of t as t squared plus t.";
    if(call){
      const rule=body.appendChild(document.createElement("div"));
      rule.className="statement";rule.innerHTML=written(patterns[0]!);
      body.appendChild(document.createElement("p")).textContent="The first t in the right side gets squared. The other t is added once.";
    }
    return ()=>service.dispose();
  });
}

function define(stack:Visits,letter:"f"|"g",trigger:HTMLElement,model:Model,chosen:Address,binding:string){
  const {choice}=model.locate(chosen);
  const first=letter==="f";
  stack.enter("definition."+letter,"The rule for "+letter,"The selected symbol",trigger,body=>{
    body.innerHTML=`<div class="statement">${written(patterns[first?0:1]!)}</div>
      <p>The input may be any real number. The variable t belongs to this definition.</p>
      <p>${first?"The same input plays two roles. It is squared and then added.":"Add one to the input. The result is the number that f receives."}</p>`;
    if(choice.site>=0){
      const params=model.read({sheet:letter}).letters;
      const targets=params.filter(c=>c.symbol==="t").slice(1);
      const selected=first&&!choice.first?targets.filter((_,k)=>k===choice.site):targets;
      const paths=body.querySelectorAll("path");
      for(const token of selected)paths[params.indexOf(token)]!.classList.add("chosen");
      body.dataset["from"]=choice.key;
      body.appendChild(document.createElement("p")).textContent=!first?
        "This t receives x. The complete result of g is the input to f.":binding;
    }
  });
}

function inspector(stack:Visits,model:Model,scene:Scene,hit:ReturnType<typeof pickHere>,trigger:HTMLElement,
  choose:(a:Address)=>void,input:()=>number){
  const direct=hit.kind==="hit"?hit.choice:undefined;
  const candidates=hit.kind==="ambiguous"?hit.choices:scene.choices;
  stack.enter("inspect","Read a symbol","The article",trigger,body=>{
    body.className="inspect";
    body.innerHTML=`<figure></figure><label>Symbol or operation <select aria-label="Symbol or operation"></select></label>
      <div class="notice"></div><div class="answer" hidden>
        <p class="say"></p><p class="syntax"></p><p class="role"></p>
        <details class="meaning"><summary>Expansion and meaning</summary>
          <p></p><p></p></details>
        <p class="first"></p><div class="steps"></div>
      </div>`;
    const select=body.querySelector("select")!,answer=body.querySelector<HTMLElement>(".answer")!;
    const notice=body.querySelector(".notice")!;
    const {view,service}=drawing(body.querySelector("figure")!,scene);
    select.add(new Option("Choose a symbol…",""));
    for(const c of scene.choices)select.add(new Option(c.name,c.key));
    function selectOne(c:Choice,via:"pointer"|"keyboard"){
      const address=model.save(scene.surface,c);
      choose(address);
      service.clear(via==="pointer"?"keyboard":"pointer");
      service.set(via,c.targets);
      answer.hidden=false;notice.replaceChildren();
      body.dataset["occurrence"]=c.key;body.dataset["origin"]=model.origin(c);
      select.value=c.key;
      const reading=explain(c,input());
      body.querySelector(".say")!.textContent="Read it aloud · "+reading.say;
      body.querySelector(".syntax")!.textContent=reading.syntax;
      body.querySelector(".role")!.textContent=reading.binding;
      body.querySelector(".meaning p")!.textContent=reading.expansion+" · "+reading.meaning;
      body.querySelector(".meaning p + p")!.textContent=reading.example;
      body.querySelector(".first")!.textContent=reading.first;
      const actions=body.querySelector<HTMLElement>(".steps")!;
      actions.replaceChildren();
      const source=button(actions,"First use",()=>sourceVisit(stack,model,model.locate(address).choice,source));
      for(const rule of [reading.rule,reading.rule==="f"?"g":"f"] as const){
        const go=button(actions,"Definition of "+rule,()=>define(stack,rule,go,model,address,reading.binding));
      }
    }
    function list(options:Choice[],ambiguous:boolean){
      answer.hidden=true;select.value="";
      service.clear("pointer");service.clear("keyboard");
      delete body.dataset["occurrence"];delete body.dataset["origin"];
      notice.replaceChildren(ambiguous?"These symbols are close. Which one do you mean?":"Select a symbol above, or choose an operation.");
      const actions=notice.appendChild(document.createElement("div"));actions.className="steps";
      for(const c of options)button(actions,c.name,()=>{selectOne(c,"keyboard");select.focus({preventScroll:true});});
    }
    if(direct)selectOne(direct,"pointer");
    else list(hit.kind==="ambiguous"?candidates:scene.operations,hit.kind==="ambiguous");
    select.onchange=()=>{
      const c=scene.choices.find(v=>v.key===select.value);
      if(c)selectOne(c,"keyboard");else list(scene.operations,false);
    };
    view.onclick=e=>{
      const h=pick(scene,view,e);
      if(h.kind==="hit")selectOne(h.choice,"pointer");
      if(h.kind==="ambiguous")list(h.choices,true);
    };
    return ()=>service.dispose();
  });
}

export function inspection(root:HTMLElement,plan:ReturnType<typeof workingPlan>,stack:Visits,pause:()=>void,
  input:()=>number){
  let model=syntaxModel(plan);
  const nav=document.querySelector("nav")!;
  const inspect=button(nav,"Inspect",()=>open());
  inspect.id="inspect";
  nav.insertBefore(inspect,nav.querySelector("#options"));
  const stage=root.querySelector<HTMLElement>(".underlay")!;
  const papers=Array.from(document.querySelectorAll<HTMLElement>("#definitions .statement, #argument [data-state] .statement"));
  const names=["f","g",0,1,2] as const;
  if(papers.length!==names.length)throw new LayoutGap("article","Choose the five permanent readings.");
  let saved:Address|undefined;
  let mark:SVGRectElement|undefined;
  const hint=document.createElement("span");
  hint.className="native-reading";
  hint.id="selection-label";
  nav.after(hint);
  let owner:HTMLElement|undefined;
  function release(){
    mark?.remove();mark=undefined;
    if(owner){
      delete owner.dataset["selection"];
      owner.removeAttribute("aria-describedby");
      owner=undefined;
    }
    saved=undefined;
    hint.textContent="";
  }
  function releaseWork(){if(saved?.surface.sheet==="work")release();}
  root.dataset["revision"]=model.revision;
  const slots=[...papers,stage].map((host,i)=>{
    const v=host.querySelector("svg")!;
    const sheet=names[i];
    const surface=():Surface=>sheet===undefined?
      {sheet:"work",p:Number(root.dataset["at"]),continuous:stage.hasAttribute("data-continuous")}:{sheet};
    const active=()=>host===stage?root.hasAttribute("data-live")&&host.hasAttribute("data-present"):
      !host.hasAttribute("data-covered");
    const trigger=host===stage?inspect:host;
    const remember=(a:Address)=>{
      const {scene,choice}=model.locate(a);
      release();
      saved=a;owner=trigger;
      trigger.dataset["selection"]=a.key;
      trigger.setAttribute("aria-describedby",hint.id);
      hint.textContent="Selected "+choice.name+". Reopen to inspect this occurrence.";
      const b=extent(scene.entries.filter((_,k)=>choice.targets.includes(scene.letters[k]!.key)).map(e=>e.mark));
      const target=scene.letters.find(l=>choice.targets.includes(l.key));
      const view=host===stage&&target?Array.from(host.querySelectorAll<SVGPathElement>('path[visibility="visible"]'))
        .find(path=>path.dataset["part"]===target.part)?.ownerSVGElement:v;
      mark=svg(view??v,"rect",{"data-return":choice.key,x:b.left-.065,y:b.top-.075,
        width:b.right-b.left+.13,height:b.bottom-b.top+.15,rx:.075,fill:"none",
        stroke:"var(--relation)","stroke-width":.035,"pointer-events":"none"});
    };
    if(host!==stage){
      host.tabIndex=0;
      host.setAttribute("aria-keyshortcuts","Enter");
      host.title="Select a symbol or press Enter to inspect";
      host.onkeydown=e=>{
        if(e.key!=="Enter"||!active())return;
        e.preventDefault();read();
      };
    }
    const events=host===stage?host:v;
    events.onpointerdown=e=>{if(e.button===0&&active())pause();};
    events.onclick=e=>{if(active())read(e);};
    function read(e?:MouseEvent){
      pause();
      const scene=model.read(surface());
      const resume=saved&&saved.surface.sheet===scene.surface.sheet&&
        scene.choices.find(c=>c.key===saved!.key&&c.source===saved!.source);
      const target=e?.target instanceof Element?e.target.closest("svg"):undefined;
      const hit=e?pick(scene,target??v,e):resume?{kind:"hit" as const,choice:resume}:{kind:"miss" as const};
      inspector(stack,model,scene,hit,trigger,remember,input);
    }
    return {host,v,read,active};
  });
  function open(){
    const previous=slots.find(s=>saved&&s.host===(owner===inspect?stage:owner)&&s.active());
    if(previous&&saved?.surface.sheet==="work")return previous.read();
    const visible=slots.filter(s=>s.active()).map(s=>({s,r:s.v.getBoundingClientRect()}))
      .filter(({r})=>r.height&&r.top<innerHeight&&r.bottom>0);
    const target=visible.find(({s})=>s.host===stage)??visible.sort((a,b)=>
      Math.abs(a.r.top-innerHeight/2)-Math.abs(b.r.top-innerHeight/2))[0];
    (target?.s??slots[0]!).read();
  }
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!stack.keys().length)release();});
  document.addEventListener("pointerdown",e=>{
    if(!stack.keys().length&&e.target instanceof Node&&!owner?.contains(e.target)&&!stage.contains(e.target))release();
  });
  return {releaseWork,release,revise(revision:string){
    if(revision===model.revision)return;
    release();
    model=syntaxModel(plan,revision);
    root.dataset["revision"]=model.revision;
  }};
}
