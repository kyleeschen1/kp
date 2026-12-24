import { number,svg } from "../night/dom.ts";
import { timeline } from "../night/timeline.ts";
import "./lesson-reader.css";

// A page uses a sample of a checked model or a prepared series at the same
// clock position. The SVG curve supplies no data back to the explanation.
export type LessonPage={
  id:string;name:string;text:string;math:string;fact:string;link:string;
  label:string;unit:string;value:(seconds:number)=>number;
};
export type LessonBook={title:string;intro:string;horizon:number;pages:readonly LessonPage[];at:number};

function plot(host:HTMLElement,page:LessonPage,horizon:number) {
  const ink=svg(host,"svg",{viewBox:"0 0 460 170",role:"img"});
  const points=Array.from({length:501},(_,i)=>page.value(horizon*i/500));
  const peak=Math.max(.001,...points.map(v=>Math.abs(v)));
  const px=(p:number)=>14+432*p,py=(v:number)=>85-v*74/peak;
  svg(ink,"path",{d:"M14 10V160M14 85H446",class:"axis"});
  for(let t=2;t<=horizon;t+=2)
    svg(ink,"path",{d:`M${px(t/horizon)} 81v8`,class:"axis"});
  svg(ink,"path",{class:"course-curve",d:"M"+points.map((x,i)=>px(i/500).toFixed(2)+" "+py(x).toFixed(2)).join("L")});
  const line=svg(ink,"line",{y1:6,y2:164,class:"cursor"});
  const focus=svg(ink,"circle",{r:5.5});
  return (p:number)=>{
    const x=String(px(p)),v=page.value(p*horizon);
    line.setAttribute("x1",x);line.setAttribute("x2",x);
    focus.setAttribute("cx",x);focus.setAttribute("cy",String(py(v)));
    const reading=number(v,4)+" "+page.unit;
    ink.setAttribute("aria-label",page.label+" after "+number(p*horizon,3)+" s is "+reading+". Range ±"+number(peak,4)+" "+page.unit+".");
    return reading;
  };
}

export function readBook(host:HTMLElement,book:LessonBook,first=0,bookmark?:(id:string,tick:number)=>void){
  const controller=new AbortController(),signal=controller.signal;
  host.className="lesson-reader";
  host.innerHTML=`<h2></h2><p class="intro note"></p>
    <div class="controls pages" aria-label="Lesson steps"></div>
    <div class="pairing">
      <section class="reading-page"><h3></h3><p class="passage"></p>
        <div class="math-scroll"></div><p class="fact"></p><a class="open-study">Open this experiment ↗</a>
      </section>
      <figure><figcaption><span></span><output aria-live="off"></output></figcaption>
        <div class="scene"></div><div class="page-time"></div></figure>
    </div>`;
  const at=(q:string)=>host.querySelector<HTMLElement>(q)!;
  const link=host.querySelector("a")!;
  at("h2").textContent=book.title;
  at(".intro").textContent=book.intro;
  let current=book.pages[first]!,sample:(p:number)=>string;
  const buttons=book.pages.map((page,i)=>{
    const b=document.createElement("button");
    b.textContent=String(i+1);
    b.setAttribute("aria-label",`Step ${i+1}. ${page.name}`);
    b.title=page.name;
    b.addEventListener("click",()=>{clock.pause();show(i);paint(clock.position());},{signal});
    at(".pages").append(b);return b;
  });
  function show(index:number){
    current=book.pages[index]!;
    host.dataset["step"]=current.id;
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(index===i)));
    at("h3").textContent=current.name;
    at(".passage").textContent=current.text;
    // Only fixed role formulas from the equation projector reach this slot.
    at(".math-scroll").innerHTML=current.math;
    at(".fact").textContent=current.fact;
    at("figcaption span").textContent=current.label;
    at(".scene").replaceChildren();
    sample=plot(at(".scene"),current,book.horizon);
  }
  function paint(p:number){
    at("output").textContent=sample(p);
    const state=new URLSearchParams(current.link);
    const tick=Math.round(p*1000);
    state.set("at",String(tick));
    bookmark?.(current.id,tick);
    link.href="./course.html?"+state;
  }
  show(first);
  const clock=timeline(at(".page-time"),{id:"spring.lesson",initial:book.at/1000,readQuery:false,
    durationMs:book.horizon*1000,continuousTime:true,label:"Seconds after release",
    stops:[0,1,2,3,4].map(i=>i*book.horizon/4+" s"),reading:beat=>"t = "+(beat*book.horizon/4).toFixed(3)+" s",paint});
  return {pause:clock.pause,dispose(){controller.abort();clock.dispose();}};
}
