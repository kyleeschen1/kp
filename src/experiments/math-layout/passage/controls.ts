import {createKpReaderTimelinePlaybackClock} from "../../../reader/runtime/timeline-playback-clock.ts";
import {atHeight,heightOf,atTime,timeOf,duration,durationOf,dock,fromLink,writePosition} from "./travel.ts";
import type {Geometry} from "./geometry.ts";
import type {Position} from "./position.ts";
import {studio} from "./studio.ts";
import {grip} from "./drag.ts";
import {compactMode,hybridResponse,inertiaChoices} from "./compact-scroll.ts";

const distances=["Short","Regular","Generous"];
const settings=`<button type="button" id="reverse">Reverse</button>
<button type="button" id="play">Play</button>
<details id="options"><summary>Reading</summary>
<div class="choices">
  <div id="playback">
    <label>Equation <select id="stage"><option value="under">Behind text</option><option value="lift">Over text</option><option value="flow">Continuous</option><option value="feather">Feathered</option><option value="prose">Prose first</option><option value="quiet">Quiet rail</option><option value="lit">Illuminated</option><option value="anticipate">Stage · read ahead</option><option value="front">Stage in front</option><option value="back">Prose in front</option><option value="rails">Enclosing rails</option><option value="line">Fixed line lab</option></select></label>
    <label id="rail-setting">Rails <select id="rail"><option value="shown">Visible</option><option value="none">Hidden</option></select></label>
    <label id="scroll-setting">Scrolling <select id="scroll-mode"><option value="long">Long rails</option><option value="native">Compact · Native</option><option value="hybrid">Compact · Hybrid</option><option value="resistance">Compact · Resistance</option></select></label>
    <div id="hybrid-settings" hidden>
      <label>Inertia <select id="inertia">${inertiaChoices.map(ms=>`<option value="${ms}">${ms} ms</option>`).join("")}</select></label>
      <label>Response <select id="response"><option value="adaptive">By scroll speed</option><option value="fixed">Fixed</option></select></label>
      <label>Timing <select id="timing"><option value="moves">By move</option><option value="uniform">Uniform</option></select></label>
    </div>
    <label id="marker-setting">Line style <select id="marker"><option value="plain">Plain</option><option value="fill">Progress</option><option value="point">Triangle</option></select></label>
    <label>Play speed <select id="rate">${[.5,1,1.5,2].map(r=>`<option value="${r}">${r}×</option>`).join("")}</select></label>
    ${["Use the input twice","Replace both calls"].map((name,i)=>`<label>${name}
      <select id="distance-${i}" aria-label="Scroll length · ${name}">${distances.map(x=>`<option>${x}</option>`).join("")}</select>
    </label>`).join("")}
    <p>Drag the line or use its arrow keys. Press Space to play or pause.</p>
    <p id="rail-keys" hidden>Up and down visit equations. Left and right visit sentence edges. Hold Shift for fine steps. Click a sentence to reread it.</p>
    <a id="permalink" href="#composition">Link to this moment</a>
  </div>
</div></details>`;

type Reader={root:HTMLElement;rail:HTMLElement;records:HTMLElement[];passages:HTMLElement[];
  geometry:()=>Geometry;current:()=>Position;show:(at:Position,manual?:boolean)=>void;invalidate:()=>void;stopMotion:()=>void};

export function controls(reader:Reader){
  const {root,rail,passages,records,geometry:g,current,show}=reader;
  const nav=document.querySelector("nav")!;
  nav.insertAdjacentHTML("beforeend",settings);
  nav.querySelector<HTMLAnchorElement>("a[href='#check']")!.className="check-link";
  const menu=nav.querySelector<HTMLDetailsElement>("#options")!;
  const rate=nav.querySelector<HTMLSelectElement>("#rate")!;
  const play=nav.querySelector<HTMLButtonElement>("#play")!;
  const reverse=nav.querySelector<HTMLButtonElement>("#reverse")!;
  const permalink=menu.querySelector<HTMLAnchorElement>("#permalink")!;
  function select(field:HTMLSelectElement,initial:string){
    field.value=new URL(location.href).searchParams.get(field.id)??initial;
    if(field.selectedIndex<0)field.value=initial;
  }
  select(rate,"1");
  const stage=nav.querySelector<HTMLSelectElement>("#stage")!;
  select(stage,"under");
  const params=new URL(location.href).searchParams;
  const scrolling=nav.querySelector<HTMLSelectElement>("#scroll-mode")!;
  scrolling.value=compactMode(params.get("scroll")??undefined)??(params.get("scroll")==="long"?"long":"hybrid");
  const hybrid=nav.querySelector<HTMLElement>("#hybrid-settings")!;
  const inertia=hybrid.querySelector<HTMLSelectElement>("#inertia")!;
  const response=hybrid.querySelector<HTMLSelectElement>("#response")!;
  const timing=hybrid.querySelector<HTMLSelectElement>("#timing")!;
  select(inertia,"55");
  select(response,"adaptive");
  select(timing,"moves");
  let tuning=hybridResponse(inertia.value,response.value);
  function writeScroll(params:URLSearchParams){
    params.delete("scroll-mode");
    if(stage.value==="rails")params.set("scroll",scrolling.value);
    else params.delete("scroll");
    for(const field of [inertia,response,timing]){
      if(hybrid.hidden)params.delete(field.id);
      else params.set(field.id,field.value);
    }
  }
  for(const field of [scrolling,inertia,response,timing])field.onchange=()=>{
    pause();
    tuning=hybridResponse(inertia.value,response.value);
    setStage();
    const url=new URL(location.href);
    writeScroll(url.searchParams);
    history.replaceState(history.state,"",url);
    if(field===scrolling||field===timing)reader.invalidate();
    link();
  };
  if(stage.value==="line"&&!params.has("steps")&&!params.has("depth"))stage.value="rails";
  const lines=nav.querySelector<HTMLSelectElement>("#rail")!;
  select(lines,"shown");
  lines.onchange=()=>{root.dataset["rails"]=lines.value;link();};
  const marker=nav.querySelector<HTMLSelectElement>("#marker")!;
  select(marker,"plain");
  marker.onchange=()=>{root.dataset["marker"]=marker.value;link();};
  const solid=matchMedia("(forced-colors: active), (prefers-reduced-transparency: reduce), (prefers-contrast: more)");
  let requested=stage.value;
  function setStage(){
    stage.disabled=solid.matches;
    stage.value=solid.matches?"under":requested;
    menu.querySelector<HTMLElement>("#marker-setting")!.hidden=stage.value!=="line";
    menu.querySelector<HTMLElement>("#rail-setting")!.hidden=stage.value!=="rails";
    menu.querySelector<HTMLElement>("#scroll-setting")!.hidden=stage.value!=="rails";
    const mode=stage.value==="rails"&&compactMode(scrolling.value);
    hybrid.hidden=mode!=="hybrid";
    if(mode==="hybrid")root.dataset["timing"]=timing.value;
    else delete root.dataset["timing"];
    if(mode)root.dataset["scroll"]=mode;
    else delete root.dataset["scroll"];
    root.toggleAttribute("data-enclosed",stage.value==="rails");
    root.dataset["rails"]=lines.value;
    root.dataset["marker"]=marker.value;
    const fixed=["anticipate","front","back","line","rails"].includes(stage.value);
    if(fixed)root.dataset["plane"]=stage.value==="rails"?"line":stage.value;
    else delete root.dataset["plane"];
    root.dataset["stage"]=fixed?"lit":stage.value;
    menu.querySelector<HTMLElement>("#rail-keys")!.hidden=!fixed&&stage.value!=="quiet"&&stage.value!=="lit";
  }
  setStage();
  stage.onchange=()=>{pause();requested=stage.value;setStage();tuner.switchMode();reader.invalidate();};
  solid.addEventListener("change",()=>{pause();setStage();tuner.switchMode();if(root.hasAttribute("data-live"))reader.invalidate();});
  passages.forEach((p,i)=>{
    const selectLength=nav.querySelector<HTMLSelectElement>("#distance-"+i)!;
    select(selectLength,"Regular");
    const change=()=>p.dataset["distance"]=selectLength.value;
    change();
    selectLength.onchange=()=>{pause();change();reader.invalidate();link();};
    return selectLength;
  });
  function link(){
    if(!root.hasAttribute("data-live"))return;
    const url=new URL(location.href);
    const at=current();
    writePosition(url,g(),at,passages[at.move]!.id);
    for(const field of menu.querySelectorAll<HTMLSelectElement>("select"))url.searchParams.set(field.id,field.value);
    writeScroll(url.searchParams);
    if(stage.value!=="line")for(const key of ["marker","steps"])url.searchParams.delete(key);
    if(stage.value!=="rails")url.searchParams.delete("rail");
    tuner.write(url);
    permalink.href=url.href;
  }
  function open(url:URL){
    if(!root.hasAttribute("data-live"))return;
    const hash=url.hash.slice(1);
    const i=passages.findIndex(p=>p.id===hash),j=records.findIndex(r=>r.id===hash);
    if(i<0&&j<0)return;
    pause();
    const s=g().spans[i];
    const at=i<0?dock(j,g()):fromLink(url,i,s!)??{move:i,travel:g().quiet?s!.enter:s!.begin};
    show(at);
    return true;
  }
  // A repeated fragment can scroll natively without a hashchange. Only
  // take that click when we can restore the requested live proof position.
  document.addEventListener("click",event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const link=event.target instanceof Element?event.target.closest("a"):null;
    if(link instanceof HTMLAnchorElement&&link.href===location.href&&link.hash&&
        !link.target&&!link.hasAttribute("download")&&open(new URL(link.href)))event.preventDefault();
  });
  window.addEventListener("hashchange",()=>open(new URL(location.href)));
  window.addEventListener("load",()=>requestAnimationFrame(()=>open(new URL(location.href))),{once:true});
  // The native toggle event is queued. Populate the link in the initiating
  // click as well so the first focus or copy never sees an older address.
  menu.querySelector("summary")!.addEventListener("click",()=>{pause();link();});
  menu.ontoggle=()=>{if(menu.open){pause();link();}};
  document.addEventListener("pointerdown",e=>{
    if(e.target instanceof Node&&!menu.contains(e.target))menu.open=false;
  });
  const tuner=studio({root,rate,passages,geometry:g,current,show,pause,invalidate:reader.invalidate,
    address:()=>{link();return permalink.href;}});
  let total=duration;
  const make=()=>createKpReaderTimelinePlaybackClock({id:"composition",durationMs:total/Number(rate.value)});
  let clock=make(),direction:"forward"|"rewind"="forward";
  function project(){
    const playing=clock.getStatus()==="playing";
    root.dataset["playing"]=String(playing);
    play.textContent=playing&&direction==="forward"?"Pause":"Play";
    reverse.textContent=playing&&direction==="rewind"?"Pause":"Reverse";
  }
  function bind(){
    clock.subscribe(sample=>{
      if(sample.source==="autoplay")show(atTime(g(),sample.progress*total));
      if(sample.settled)project();
    });
    project();
  }
  bind();
  function pausePlayback(){
    if(clock.getStatus()!=="playing")return;
    clock.pause();
    project();
  }
  function pause(){
    reader.stopMotion();
    pausePlayback();
  }
  function run(requested:typeof direction){
    if(!root.hasAttribute("data-live"))return;
    reader.stopMotion();
    if(clock.getStatus()==="playing"&&direction===requested){pause();return;}
    total=durationOf(g());
    clock.dispose();
    clock=make();
    direction=requested;
    bind();
    menu.open=false;
    const start=Math.min(1,Math.max(0,timeOf(g(),current())/total));
    const stopAt=requested==="forward"?1:0;
    clock.seek(start===stopAt?1-stopAt:start);
    clock.play({direction,stopAt});
    project();
  }
  play.onclick=()=>run("forward");
  reverse.onclick=()=>run("rewind");
  rate.onchange=()=>{pause();tuner.speed();link();};
  passages.forEach((passage,move)=>passage.querySelector(".cue")!.addEventListener("click",e=>{
    if(!root.hasAttribute("data-live")||!g().quiet||!window.getSelection()?.isCollapsed||
        e.target instanceof Element&&e.target.closest("button,a"))return;
    pause();
    show({move,travel:g().spans[move]!.enter});
  }));
  function key(k:string,fine:boolean){
    if(k===" "&&clock.getStatus()!=="playing"){run("forward");return;}
    pause();
    const at=current(),i=at.move+at.travel;
    if(g().quiet){
      const forward=["ArrowRight","ArrowDown","PageDown"].includes(k);
      if(k==="Home"||k==="End"){show(atTime(g(),k==="Home"?0:durationOf(g())));return;}
      if(!k.startsWith("Arrow")&&!k.startsWith("Page"))return;
      if(fine){show(atTime(g(),timeOf(g(),at)+(forward?30:-30)));return;}
      const y=heightOf(g(),at);
      // Keep exact corridor endpoints when seeking. Round-tripping through
      // page pixels can leave a vanishingly small copy on the wrong side.
      const lines=k==="ArrowLeft"||k==="ArrowRight"?
        g().spans.flatMap((s,move)=>s.fixed?.radius||s.fixed?.enclosed?
          [{move,travel:s.begin},{move,travel:s.finish}]:
          [s.start+s.lead,s.start+s.clear].map(c=>atHeight(g(),c))):
        g().centers.map((_,i)=>dock(i,g()));
      const next=forward?lines.find(c=>heightOf(g(),c)>y+.51):lines.reverse().find(c=>heightOf(g(),c)<y-.51);
      if(next)show(next);
      return;
    }
    if(k==="Home"||k==="End")show(dock(k==="Home"?0:2));
    if(k==="PageUp"||k==="PageDown")
      show(dock(k==="PageUp"?Math.max(0,Math.ceil(i)-1):Math.min(2,Math.floor(i)+1)));
    if(k.startsWith("Arrow"))show(atTime(g(),timeOf(g(),at)+(["ArrowDown","ArrowRight"].includes(k)?75:-75)));
  }
  const drag=grip(root,rail,g,current,at=>{pause();show(at,!g().spans[0]?.fixed);},key,
    ()=>g().mode?tuner.values().gain*.4:(root.dataset["stage"]==="prose"||g().quiet)?tuner.values().gain:1);
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"){
      pause();drag.cancel();
      if(menu.open){menu.open=false;menu.querySelector("summary")!.focus({preventScroll:true});}
    }
  });
  document.addEventListener("visibilitychange",()=>{if(document.hidden){pause();drag.cancel();}});
  window.addEventListener("wheel",pausePlayback,{passive:true});
  window.addEventListener("touchstart",pausePlayback,{passive:true});
  return {pause,pausePlayback,menu,drag,link,open,tuner,response:()=>tuning,refresh(line:number){
    const {handle}=drag;
    const at=current(),f=timeOf(g(),at)/durationOf(g());
    handle.style.top=(line-g().top)+"px";
    handle.setAttribute("aria-valuenow",String(Math.round(f*1000)/10));
    handle.setAttribute("aria-valuetext",`Step ${at.move+1} of 2, ${Math.round(100*(at.progress??0))} percent`);
    if(menu.open)link();
  }};
}
