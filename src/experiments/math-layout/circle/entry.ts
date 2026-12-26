import {createKpReaderTimelinePlaybackClock} from "../../../reader/runtime/timeline-playback-clock.ts";
import {distributionMs,splitMs} from "../lesson-time.ts";
import {angle,decimal,degreesText,fromPointer,mirror,narrowWave,plateFor,plates,powers,radian,readAngle,wave,weave,type Plate} from "./model.ts";
import {strokes} from "./paths.ts";

const root=document.documentElement;
const query=(selector:string)=>document.querySelector<HTMLElement>(selector)!;
const slider=document.querySelector<HTMLInputElement>("#angle")!;
const output=document.querySelector("output")!;
const nav=Array.from(document.querySelectorAll<HTMLAnchorElement>("nav a"));
const next=document.querySelector<HTMLAnchorElement>("#next")!;
const narrow=matchMedia("(max-width:46rem)");
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const clock=createKpReaderTimelinePlaybackClock({id:"unit-circle",durationMs:distributionMs*2});
const views=plates.map(id=>{
  const el=query("#"+id),plots=Array.from(el.querySelectorAll<SVGSVGElement>(".plate"));
  const action=el.querySelector("button")!;
  return {id,plots,action,caption:action.querySelector("span")!,name:action.textContent!,
    theta:el.querySelector<HTMLElement>(".theta"),
    paths:plots.map(svg=>Array.from(svg.querySelectorAll<SVGPathElement>("[data-mark]"))),
    values:Array.from(el.querySelectorAll<HTMLElement>("[data-val]"))};
});
let current=views[0]!,degrees=readAngle(new URLSearchParams(location.search).get("angle"));
let drag:{pointer:number;inverse:DOMMatrix;svg:SVGSVGElement}|undefined;
type Motion={from:number;to:number;wrap:boolean;paused:boolean;time:number};
let motion:Motion|undefined;
function save(){
  const url=new URL(location.href);
  url.searchParams.set("angle",String(degrees));
  history.replaceState(null,"",url);
}
function draw(value:number,wrap=false){
  degrees=value;
  const {id,values,paths,theta,caption,name}=current;
  const compact=id==="wave"&&narrow.matches;
  const thread=id==="powers"&&motion?weave(motion.from,motion.to,clock.getSnapshot().progress):undefined;
  if(thread)degrees=value=thread.degrees;
  const a=angle(value),ink=strokes(id,a,wrap,compact?narrowWave:wave,thread?.steps);
  for(const path of paths[compact?1:0]!)path.setAttribute("d",ink[path.dataset["mark"]!]!);
  if(theta){
    const middle=a.radians/2;
    // Keep the arc label away from the coordinate lines, including a half turn.
    const labelAngle=a.radians<.65?-.32:Math.abs(Math.cos(middle))<.24?1.26:Math.min(2.83,middle);
    const r=id==="measure"?104:84,origin=id==="measure"?266:253,w=id==="measure"?532:544;
    theta.style.left=100*(origin+r*Math.cos(labelAngle))/w+"%";
    theta.style.top=100*(origin-r*Math.sin(labelAngle))/w+"%";
    theta.hidden=a.radians<.05;
  }
  for(const el of values){
    const k=el.dataset["val"];
    if(k==="period"){
      const {period}=powers(a);
      el.textContent=thread?`Step ${Math.floor(thread.steps)}`:period?`Back at 1 after ${period} ${period===1?"step":"steps"}.`:"The first 90 steps.";
    }else if(k==="radians"||k==="x"||k==="y")el.textContent=decimal(a[k]);
  }
  const label=degreesText(value);
  slider.value=String(value);
  slider.setAttribute("aria-valuetext",label);
  output.value=label;
  caption.textContent=motion?(motion.paused?"Resume":"Pause"):id==="powers"&&value===144?"Weave 90 steps":
    id==="shadows"&&mirror(value)===value?"Try another angle":name;
}
function stop(){
  if(!motion)return;
  clock.pause();motion=undefined;
  draw(degrees);save();
}
clock.subscribe(sample=>{
  if(!motion)return;
  const {from,to,wrap}=motion;
  const t=sample.progress;
  if(sample.settled)motion=undefined;
  draw(t===1?to:Math.max(0,Math.min(360,from+(to-from)*t)),wrap&&t<1);
  if(sample.settled)save();
});
function run(m:Motion){
  const remaining=1-clock.getSnapshot().progress;
  clock.play({direction:"forward",stopAt:1,...(current.id==="wave"||current.id==="powers"?{}:{settlement:{durationMs:m.time*remaining}})});
}
function play(id:Plate){
  if(motion){
    if(motion.paused){
      motion.paused=false;
      run(motion);
    }else{
      clock.pause();motion.paused=true;
      draw(degrees,motion.wrap);save();
    }
    return;
  }
  const from=id==="wave"||id==="measure"?0:degrees;
  const to=id==="wave"?360:id==="measure"?radian:id==="powers"?(degrees===144?137:144):
    mirror(from)===from?137:mirror(from);
  if(reduced.matches){draw(to);save();return;}
  clock.seek(0);
  motion={from,to,wrap:id==="measure",paused:false,time:id==="measure"?distributionMs:splitMs};
  draw(from,motion.wrap);
  run(motion);
}
function release(){
  if(!drag)return;
  const {svg,pointer}=drag;
  drag=undefined;
  if(svg.hasPointerCapture(pointer))svg.releasePointerCapture(pointer);
  save();
}
function open(){
  const target=readAngle(new URLSearchParams(location.search).get("angle"));
  release();clock.pause();motion=undefined;
  const id=plateFor(location.hash),index=plates.indexOf(id);
  current=views[index]!;
  root.dataset["plate"]=id;
  nav.forEach((el,i)=>{if(i===index)el.setAttribute("aria-current","page");else el.removeAttribute("aria-current");});
  const link=nav[(index+1)%plates.length]!;
  next.setAttribute("href",link.hash);next.firstChild!.textContent=link.textContent+" ";
  document.title="The unit circle · "+nav[index]!.textContent+" · Kinetic Press";
  draw(target);
  window.scrollTo(0,0);
}
function dragPoint(e:PointerEvent){
  if(!drag||drag.pointer!==e.pointerId)return;
  const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(drag.inverse);
  const d=fromPointer(current.id,x,y,narrow.matches?narrowWave:wave);
  if(d!==undefined)draw(Math.round(d*10)/10);
}
for(const v of views){
  v.action.onclick=()=>play(v.id);
  for(const svg of v.plots){
    svg.onpointerdown=e=>{
      if(e.button!==0||drag)return;
      const matrix=svg.getScreenCTM();
      if(!matrix)return;
      stop();
      drag={pointer:e.pointerId,inverse:matrix.inverse(),svg};
      svg.setPointerCapture(e.pointerId);
      dragPoint(e);
    };
    svg.onpointermove=dragPoint;
    svg.onlostpointercapture=svg.onpointercancel=svg.onpointerup=e=>{
      if(drag?.pointer===e.pointerId)release();
    };
  }
}
narrow.addEventListener("change",()=>draw(degrees,motion?.wrap));
slider.oninput=()=>{const value=slider.valueAsNumber;stop();draw(value);};
slider.onchange=save;
window.addEventListener("keydown",e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target===slider)return;
  if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight")return;
  e.preventDefault();stop();
  const delta=(e.key==="ArrowRight"?1:-1)*(e.shiftKey?10:1);
  draw(Math.max(0,Math.min(360,Math.round(degrees+delta))));save();
});
// Freeze a live sample before changing the fragment. Each history entry
// then owns its angle, including a back navigation during a turn.
for(const link of [...nav,next])link.addEventListener("click",event=>{
  if(event.button||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
  event.preventDefault();
  release();stop();
  if(location.hash!==link.hash)history.pushState(null,"",link.hash);
  open();
});
// Restoring a different angle also changes the query. That traversal
// may emit popstate without a fragment-only hashchange.
window.addEventListener("popstate",open);
window.addEventListener("hashchange",()=>{if(plateFor(location.hash)!==current.id)open();});
window.addEventListener("resize",release);
window.addEventListener("pagehide",e=>{release();stop();if(!e.persisted)clock.dispose();});
document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
open();
