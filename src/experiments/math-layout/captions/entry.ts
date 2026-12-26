import {clock,station,readingPosition,lessons,type Lesson} from "./score.ts";
import {coordinates,turn} from "../rotation/model.ts";
import {angleRadius,circleInk,numberInk} from "../rotation/ink.ts";
import {scrollMotion,hybridResponse} from "../passage/compact-scroll.ts";
import {smooth,span} from "../passage/corridor.ts";

const article=document.querySelector("main")!;
const viewport=article.querySelector<HTMLElement>(".viewport")!;
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const print=matchMedia("print");
const response=hybridResponse("35","adaptive");
let shift=0,frame=0,lead=0;
function schedule(){
  if(!frame)frame=requestAnimationFrame(()=>project(performance.now()));
}

function geometry(top:number,starts:number[],em:number,height:number,prior:number){
  const map=clock(top,starts,em,height,prior);
  // Give Hybrid room on both sides of the bar. Filtering only the angle
  // let the document escape before the vector reached its endpoint.
  const margin=Math.min(4*em,starts[2]!*.6,starts[3]!-starts[2]!);
  const start=map.start-margin,end=map.release+margin;
  const operation=span(start,end,map.release,em,height*readingPosition,height,em,0,"lit",em,
    {source:start,target:end},{top:map.start,bottom:map.release,
      railStart:start-em,railEnd:end,steps:"continuous"});
  const position=(y:number)=>{
    const progress=Math.max(0,Math.min(1,(y-start)/(end-start)));
    return {move:0,travel:progress,progress};
  };
  return {...map,operation,position};
}

function mount(lesson:Lesson){
  const root=document.getElementById(lesson.id)!;
  const head=root.querySelector<HTMLElement>(".head")!;
  const illustration=root.querySelector<HTMLElement>(".illustration")!;
  const captions=root.querySelector<HTMLElement>(".captions")!;
  const lines=Array.from(captions.querySelectorAll("p"));
  const draw=circleInk(root.querySelector<SVGSVGElement>(".plot > svg")!,angleRadius);
  const degrees=root.querySelector<HTMLElement>(".degrees")!;
  const form=root.querySelector<HTMLButtonElement>(".form");
  const symbols=root.querySelector<HTMLElement>('[id$="-symbols"]');
  const numbers=root.querySelector<HTMLElement>('[id$="-numbers"]');
  const paintNumbers=numbers?numberInk(numbers,root.querySelector<HTMLTemplateElement>("template")!):undefined;
  const link=root.querySelector<HTMLAnchorElement>(".link")!;
  const fold=root.querySelector<HTMLButtonElement>(".fold")!;
  const slider=root.querySelector<HTMLInputElement>("input")!;
  const track=root.querySelector<HTMLElement>(".track")!;
  const motion=scrollMotion();
  let map:ReturnType<typeof geometry>|undefined;
  let exactPixel:number|undefined;
  let origin=0;
  let current=0,p=0,numeric=false,active=false;
  let saved:{index:number;p:number}|undefined;
  const id=lesson.id;

  function address(index:number,value:number){
    const url=new URL(location.href);
    url.hash=lines[index]!.id;
    if(index===2)url.searchParams.set("angle",String(value*90));
    else url.searchParams.delete("angle");
    if(numeric)url.searchParams.set("form","numbers");
    else url.searchParams.delete("form");
    return url.href;
  }
  function paint(index:number,fraction:number){
    current=index;
    p=fraction;
    const cue=lesson.cues[index]!;
    const state=turn(p*90),text=coordinates(state);
    draw(state,text);
    if(numeric)paintNumbers?.(state);
    if(degrees.textContent!==text.degrees)degrees.textContent=text.degrees;
    if(map){
      root.dataset["focus"]=active?cue.focus.join(" "):"";
      root.dataset["cue"]=cue.id;
    }
    lines.forEach((line,i)=>{
      if(i===index&&map&&active)line.setAttribute("aria-current","step");
      else line.removeAttribute("aria-current");
    });
    slider.value=String(state.degrees);
    slider.setAttribute("aria-valuetext",text.degrees);
    root.style.setProperty("--progress",String(p));
    root.toggleAttribute("data-landed",p===1);
    link.href=address(index,p);
  }
  function setForm(show:boolean){
    if(!form||!symbols||!numbers)return;
    numeric=show;
    numbers.hidden=!numeric;
    symbols.hidden=numeric;
    form.textContent=numeric?"Symbols":"Numbers";
    paint(current,p);
  }
  function reveal(amount:number){
    root.style.setProperty("--arrow",String(amount));
    track.toggleAttribute("data-ready",amount>.95);
  }
  function measure(prior:number,em:number,height:number){
    motion.reset();
    exactPixel=undefined;
    map=undefined;
    const rect=root.getBoundingClientRect();
    const top=rect.top+scrollY-shift;
    origin=top+prior;
    if(!illustration.hidden&&!print.matches&&!reduce.matches){
      const half=parseFloat(getComputedStyle(captions).lineHeight)/2;
      const first=lines[0]!.getBoundingClientRect().top+half;
      const above=first-rect.top;
      const anchor=station(height,above,em);
      if(anchor!==undefined){
        // The horizontal bar owns the transform stop. Measure its center
        // separately from the first line of the accompanying sentence.
        const starts=lines.map((line,i)=>{
          const rect=(i===2?track:line).getBoundingClientRect();
          return rect.top+(i===2?rect.height/2:half)-first;
        });
        // A tall screen can already show the first arrow above its station
        // at scroll zero. Reserve just that deficit before the introduction.
        const extra=lesson===lessons[0]?Math.max(0,anchor-(top+above-lead)):lead;
        if(extra!==lead){
          article.style.setProperty("--lead",extra+"px");
          origin+=extra-lead;
          lead=extra;
        }
        map=geometry(origin-prior+above-anchor,starts,em,height,prior);
      }
    }
    root.toggleAttribute("data-live",!!map);
    if(!map){
      if(lesson===lessons[0]&&lead){
        article.style.removeProperty("--lead");
        origin-=lead;
        lead=0;
      }
      root.style.removeProperty("--pin");
      root.style.removeProperty("--matrix");
      delete root.dataset["focus"];
      delete root.dataset["cue"];
      reveal(1);
    }
    paint(current,p);
    return map?.added??0;
  }
  function sample(y:number,now:number,selected:boolean){
    if(!map)return 0;
    if(active!==selected){
      active=selected;
      paint(current,p);
    }
    const {operation}=map;
    const direct=y===exactPixel;
    let shown=y;
    if(!direct){
      exactPixel=undefined;
      const target=map.position(y);
      if(y>operation.start&&y<operation.end){
        const result=motion.sample("hybrid",[operation],target,y,now,()=>operation.length,response);
        // Taper back to native scrolling outside the action. Near contact
        // one playhead owns the paper, the pointer and all mathematical ink.
        if(result.pose){
          const edge=Math.min(y-operation.start,operation.end-y);
          const blend=smooth(edge/(map.start-operation.start));
          shown+=blend*(operation.start+result.pose.progress*operation.length-y);
        }
        if(result.pending)schedule();
      }else motion.seed(y,now,target);
    }
    const at=map.at(shown);
    root.style.setProperty("--pin",at.pin+"px");
    if(form)root.style.setProperty("--matrix",String(at.matrix));
    reveal(at.reveal);
    if(!direct&&(current!==at.index||at.progress!==p))paint(at.index,at.progress);
    return at.shift+(y-shown);
  }
  function seek(index:number,fraction:number,align=true){
    if(illustration.hidden){setFold(false);layout(false);}
    if(map){
      const pixel=index===2?map.seek(fraction):map.stops[index]!;
      window.scrollTo({top:pixel,behavior:"instant"});
      exactPixel=scrollY;
      motion.seed(scrollY,performance.now(),map.position(pixel));
      project(performance.now());
    }else if(align)head.scrollIntoView({block:"center"});
    paint(index,fraction);
  }
  function setFold(closed:boolean){
    illustration.hidden=closed;
    captions.hidden=closed;
    fold.setAttribute("aria-expanded",String(!closed));
    fold.setAttribute("aria-label",(closed?"Expand ":"Collapse ")+lesson.title);
    fold.textContent=closed?"+":"−";
    if(form)form.hidden=closed;
    link.hidden=closed;
  }
  fold.onclick=()=>{
    const before=head.getBoundingClientRect().top;
    const closed=!illustration.hidden;
    if(closed)saved=map&&scrollY>=map.origin-1&&scrollY<=map.stops[3]!+1?{index:current,p}:undefined;
    setFold(closed);
    layout(false);
    if(!closed&&saved&&map)seek(saved.index,saved.p);
    else{
      // A title can be midway down its block when collapsed. Keep it
      // under the pointer even after the scroll interval disappears.
      window.scrollTo({top:origin-before,behavior:"instant"});
      project(performance.now());
    }
  };
  if(form){
    form.hidden=false;
    form.onclick=()=>setForm(!numeric);
  }
  slider.oninput=()=>seek(2,slider.valueAsNumber/90,false);
  slider.onfocus=()=>{
    if(map&&!track.hasAttribute("data-ready"))seek(2,p);
  };
  lines.forEach((line,i)=>{
    line.tabIndex=0;
    line.setAttribute("role","button");
    const visit=()=>seek(i,i===3?1:0);
    line.onclick=()=>{if(window.getSelection()?.isCollapsed)visit();};
    line.onkeydown=e=>{
      if(e.key==="Enter"||e.key===" "){e.preventDefault();visit();}
    };
  });
  function open(url:URL){
    const hash=url.hash.slice(1);
    let index=lines.findIndex(line=>line.id===hash);
    if(hash!==id&&index<0)return false;
    const raw=url.searchParams.get("angle");
    if(index<0)index=raw!==null?2:0;
    const degrees=Number(raw);
    const value=index===2&&degrees>=0&&degrees<=90?degrees/90:index===3?1:0;
    setForm(url.searchParams.get("form")==="numbers");
    seek(index,value);
    return true;
  }
  track.hidden=link.hidden=fold.hidden=false;
  return {root,measure,sample,open,priority(y:number){
    if(!map)return Infinity;
    const distance=Math.max(0,map.origin-y,y-map.stops[3]!);
    return distance;
  },restore(){
    if(!map||current!==2||scrollY<map.start-1||scrollY>map.release+1)return;
    const value=p;
    return ()=>seek(2,value);
  }};
}

const blocks=lessons.map(mount);
function project(now:number){
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  const y=scrollY;
  // A short article often shows two stages. Give the nearest explanation
  // exclusive use of the foreground, even while another block is leaving.
  const active=blocks.reduce((a,b)=>b.priority(y)<a.priority(y)?b:a);
  const next=blocks.reduce((sum,b)=>sum+b.sample(y,now,b===active),0);
  if(shift!==next){
    shift=next;
    article.style.setProperty("--shift",shift+"px");
  }
}
function layout(preserve=true){
  const restore=preserve?blocks.map(b=>b.restore()).find(Boolean):undefined;
  const em=parseFloat(getComputedStyle(article).fontSize);
  let extra=0;
  const height=viewport.offsetHeight||innerHeight;
  for(const block of blocks)extra+=block.measure(extra,em,height);
  document.body.style.setProperty("--extra",extra+"px");
  if(restore)restore();
  else project(performance.now());
}
function route(){
  const url=new URL(location.href);
  if(!blocks.some(block=>block.open(url)))schedule();
}
for(const link of article.querySelectorAll<HTMLAnchorElement>("a")){
  if(link.closest(".reference")){
    const url=new URL(link.href);
    const theme=new URL(location.href).searchParams.get("theme");
    if(theme)url.searchParams.set("theme",theme);
    if(url.hash==="#matrix")url.searchParams.set("form","numbers");
    link.href=url.href;
  }
  link.addEventListener("click",e=>{
    if(e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
    e.preventDefault();
    history.pushState(null,"",link.href);
    route();
  });
}
// Native scrolling already moved the paper. Compensate in the scroll
// event so a queued frame cannot see new page geometry with old ink.
// Only Hybrid's remaining catch-up needs the animation-frame clock.
addEventListener("scroll",()=>project(performance.now()),{passive:true});
addEventListener("resize",()=>layout());
addEventListener("popstate",route);
addEventListener("hashchange",route);
reduce.addEventListener("change",()=>layout());
print.addEventListener("change",()=>layout());
const observer=new ResizeObserver(()=>layout());
observer.observe(viewport);
observer.observe(article);
for(const block of blocks)observer.observe(block.root);
layout();
route();
addEventListener("load",()=>requestAnimationFrame(route),{once:true});
