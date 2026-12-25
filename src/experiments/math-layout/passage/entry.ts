import {KpTutorialPageScrollCoordinator} from "../../../tutorial/kp-tutorial-page-scroll-coordinator.ts";
import {projectEquationRail} from "../../../reader/runtime/equation-rail-presentation.ts";
import {orders} from "../course/composition.ts";
import {workingPlan} from "./working.ts";
import {pagePosition,suspendPose,type Position} from "./position.ts";
import {inputTracking} from "./input-tracking.ts";
import {workingInk} from "./lift.ts";
import {readingAt,readingRail} from "./flow.ts";
import {stageAt,smooth} from "./corridor.ts";
import {scrollMotion} from "./compact-scroll.ts";
import {pageGeometry,type Geometry} from "./geometry.ts";
import {controls} from "./controls.ts";
import {outline} from "./outline.ts";
import {inspection} from "./inspection.ts";
import {editions} from "./editions.ts";
import {initialInput,type TestInput} from "./definition.ts";
import {manuscript,wordOrder} from "./manuscript.ts";
import {lineVeils} from "./line-veils.ts";
import {revision} from "./source.ts";

const root=document.querySelector<HTMLElement>("#argument")!;
const records=Array.from(root.querySelectorAll<HTMLElement>("[data-state]"));
const statements=records.map(el=>el.querySelector<HTMLElement>(".statement")!);
const passages=Array.from(root.querySelectorAll<HTMLElement>("[data-move]"));
passages.forEach(wordOrder);
const veils=lineVeils(passages);
const proof=orders.fg.proof;
const plan=workingPlan();
const underlay=document.createElement("div");
underlay.className="underlay";
underlay.setAttribute("aria-hidden","true");
const ink=workingInk(underlay,plan,proof.attention);
const tracking=inputTracking(underlay,plan);
const rail=document.createElement("div");
rail.className="energy-derivation-rail";
rail.setAttribute("aria-hidden","true");
const stops=records.map(()=>document.createElement("span"));
const foreground=readingRail(rail,passages);
rail.append(...stops);
root.append(underlay,rail);
root.classList.add("energy-derivation");
root.dataset["railRefinement"]="true";
let geometry:Geometry;
const paper=pagePosition();
const motion=scrollMotion();
const article=document.querySelector<HTMLElement>("#example")!;
let shift=0;
function placePage(pixel:number){
  const next=geometry.surface?pixel-geometry.surface.logical(pixel):0;
  if(next===shift)return;
  shift=next;
  article.style.setProperty("--scroll-shift",shift+"px");
  if(shift)article.style.translate="0 var(--scroll-shift)";
  else article.style.removeProperty("translate");
}
const stageHeight=Math.max(...plan.states.map(({box})=>box.rise+box.depth));
root.style.setProperty("--box-height",String(stageHeight));
root.style.setProperty("--envelope",String(plan.rise+plan.depth+2*plan.excursion));
root.style.setProperty("--excursion",String(plan.excursion));
root.style.setProperty("--box-width",String(plan.width));
let last:Position|undefined;
let requested:Position|undefined;
let suspended=false;

function measure(){
  // Print styles can remove the travel blocks before the media listener
  // disconnects the coordinator. Static paper has no scroll intervals.
  if(print.matches||!root.hasAttribute("data-live"))return [];
  const tune=nav.tuner.values();
  const next=pageGeometry(root,records,passages,underlay,stageHeight,tune,shift);
  // Showing tools below the proof can resize the article while the timed
  // ink and the paper are at different positions. Only rebase on a change
  // to the measured proof itself.
  const unchanged=next.mode&&geometry?.mode===next.mode&&geometry.band===next.band&&
    next.spans.every((s,i)=>{
      const prev=geometry.spans[i]!;
      return s.start===prev.start&&s.end===prev.end&&s.begin===prev.begin&&s.finish===prev.finish&&
        s.fixed?.scrollWindow===prev.fixed?.scrollWindow;
    });
  if(!unchanged)motion.reset();
  if(next.surface)document.body.style.setProperty("--scroll-extra",next.surface.extra+"px");
  else document.body.style.removeProperty("--scroll-extra");
  // A second invalidation may arrive before the coordinator paints.
  if(!unchanged&&!suspended&&last)last=paper.reflow(geometry,next,last);
  geometry=next;
  placePage(window.scrollY);
  requested=undefined;
  const {centers,top,spans}=geometry;
  const radius=spans[0]!.fixed?.radius;
  if(radius)root.style.setProperty("--line-height",2*radius+"px");
  const first=spans[0]!.fixed?.railStart??spans[0]!.start;
  rail.style.top=(first-top)+"px";
  rail.style.height=((spans.at(-1)!.fixed?.railEnd??spans.at(-1)!.end)-first)+"px";
  foreground.measure(spans,tune.ends);
  veils(spans[0]!.crossing==="lit"&&(!spans[0]!.fixed||root.dataset["plane"]==="back"||!!radius||!!spans[0]!.fixed?.enclosed));
  stops.forEach((stop,i)=>stop.style.top=(centers[i]!-first)+"px");
  return spans.map(({corridor},i)=>({id:String(i),passageId:passages[i]!.id,blockId:records[i]!.id,
    corridor,anchor:records[i]!}));
}

const offsets=plan.states.map(({box})=>(box.rise-box.depth-plan.rise+plan.depth)/2);
let paintedDepth:string|undefined;
function paint({move,travel,progress:preserved}:Position,pose?:Position){
  const {spans,top,centers}=geometry,s=spans[move]!;
  const {progress:projected,phase,visibility:original,y}=stageAt(s,travel);
  const tune=nav.tuner.values();
  const flow=s.continuous?readingAt(spans,move,travel,pose?.progress??projected,tune.focus,tune.anticipation):undefined;
  const line=flow?paper.align(geometry,y):y;
  const page=flow?.prose&&!s.fixed?manuscript(s,move,travel,line,tune):undefined;
  const visibility=s.fixed?1:page?page.copy:flow?Number(flow.working):original;
  // Carry the exact semantic instant over inverse projection. Round trips
  // through two different distances can drift by a floating point unit.
  const progress=preserved!==undefined&&Math.abs(preserved-projected)<1e-10?preserved:projected;
  // A timed substitution may still be running when the page comes to
  // rest. Bookmarks, inspection and manual takeover use the visible pose.
  last=pose??{move,travel,progress};
  const position=(last.move+(last.progress??progress))/spans.length;
  const depth=s.fixed?.enclosed?"behind":s.fixed?.radius?tune.treatment:undefined;
  if(paintedDepth!==depth||root.dataset["at"]!==String(position)||underlay.hasAttribute("data-continuous")!==Boolean(flow))
    inspectionState?.releaseWork();
  const offset=s.fixed?0:(page?plan.balance(position):0)+offsets[move]!+(offsets[move+1]!-offsets[move]!)*smooth(progress);
  underlay.style.setProperty("--position",`calc(${(page?.y??line)-top}px + ${offset}em)`);
  underlay.style.setProperty("--visibility",String(visibility));
  underlay.toggleAttribute("data-present",visibility>0);
  const distance=Math.min(y-s.start,s.end-y)/s.em;
  underlay.style.setProperty("--emphasis",(flow?.notice??smooth(distance/2))*100+"%");
  if(flow){
    foreground.paint(flow,travel,move);
    if(s.fixed?.radius){
      root.style.setProperty("--contact",flow.crossing*100+"%");
      root.style.setProperty("--completion",progress*100+"%");
    }else if(s.crossing==="lit")root.style.setProperty("--arrow-ink",String(1-flow.crossing));
    if(s.crossing==="quiet")root.style.setProperty("--pointer-prose",flow.crossing*100+"%");
    if(s.crossing==="prose")root.style.setProperty("--beside-text",String(flow.beside));
    underlay.style.setProperty("--passing",String(flow.crossing));
  }
  root.dataset["phase"]=phase;
  root.dataset["at"]=String(position);
  root.dataset["moveIndex"]=String(move);
  root.dataset["travel"]=String(travel);
  const frame=ink(position,s.crossing,distance,flow?.crossing??0,!!s.fixed,depth);
  tracking(frame,tune.math,!!s.fixed?.enclosed&&root.hasAttribute("data-track"));
  paintedDepth=depth;
  // Give the live equation a clear line when two records approach closely.
  const clearance=1.5+s.compact;
  records.forEach((el,i)=>{
    const record=page?.record(i);
    if(record)el.style.setProperty("--current",record.emphasis*100+"%");
    const presence=s.fixed?0:record?Number(record.present):(i===move||i===move+1)&&(flow?.working??(phase!=="record"))?
      smooth(Math.abs(centers[i]!-y)/s.em-clearance):1;
    el.toggleAttribute("data-context",!!flow&&(flow.working||i!==move+travel));
    el.style.setProperty("--presence",String(presence));
    const statement=statements[i]!;
    if(statement.hasAttribute("data-covered")!==!presence){
      statement.toggleAttribute("data-covered",!presence);
      statement.tabIndex=presence?0:-1;
    }
  });
  const relative=Math.max(0,Math.min(1,(travel-s.origin)/(s.midpoint-s.origin)));
  projectEquationRail({root,rail,centers,stops,passages,move,progress:relative});
  nav.refresh(line);
}

const coordinator=new KpTutorialPageScrollCoordinator(window,measure,projection=>{
  const active=projection.blocks.find(b=>b.ownsScroll);
  if(active&&!suspended&&!nav.drag.active()){
    if(projection.scrollChanged&&!paper.owns())nav.pausePlayback();
    const at=paper.read(geometry,{move:Number(active.id),travel:active.travel});
    placePage(projection.scrollY);
    // Programmatic scrolling echoes the exact pose already drawn by show.
    // A new native pixel or a reflow takes ownership immediately.
    if(at===requested)return;
    requested=undefined;
    const {mode,spans,band}=geometry;
    if(mode==="native"||mode==="hybrid"){
      const sample=motion.sample(mode,spans,at,projection.scrollY+band,performance.now(),
        move=>proof.moves[move]!.ms/nav.tuner.values().speed,nav.response());
      paint(at,sample.pose);
      if(sample.pending)coordinator.scheduleProjection();
    }else paint(at);
  }
});
// Invalidate the page registrations (whose ratios use viewport height)
// before the inner scroll observer can sample them in the new viewport.
const invalidate=()=>coordinator.invalidateGeometry();
function show(at:Position,manual=false){
  motion.reset();
  paper.put(geometry,at,manual);
  placePage(window.scrollY);
  requested=at;
  paint(at);
  if(geometry.mode==="native"||geometry.mode==="hybrid")
    motion.seed(window.scrollY+geometry.band,performance.now(),last!);
}
function stopMotion(){
  motion.pause();
}
const nav=controls({root,rail,records,passages,geometry:()=>geometry,current:()=>last??{move:0,travel:0},show,invalidate,stopMotion});
const resize=new ResizeObserver(invalidate);
let argument:TestInput=initialInput;
const reading=outline(root,nav,edition,suspend,()=>argument);
if(reading.live()&&root.hasAttribute("data-enclosed")&&!new URL(location.href).searchParams.has("edition")&&location.hash!=="#comparisons")
  document.body.setAttribute("data-clean","");
const inspectionState=inspection(root,plan,reading.stack,nav.pause,()=>argument);
const trials=editions(reading.stack,s=>{
  nav.pause();
  argument=s.input;
  inspectionState.revise(revision(s));
});
function suspend(trigger:HTMLElement){
  trials.pause();
  const live=root.hasAttribute("data-live");
  const resume=live&&last&&(root.contains(trigger)||trigger.id==="inspect")?
    suspendPose(geometry,last,scrollY,innerHeight):undefined;
  const anchor=trigger.getBoundingClientRect().top/innerHeight;
  suspended=true;
  return ()=>{
    suspended=false;
    if(resume&&root.hasAttribute("data-live")){
      const {position,scroll}=resume(geometry,innerHeight);
      window.scrollTo({top:scroll,behavior:"instant"});
      show(position,true);
    }else if(trigger.isConnected){
      window.scrollBy({top:trigger.getBoundingClientRect().top-anchor*innerHeight,behavior:"instant"});
    }
  };
}
const print=matchMedia("print");
function edition(){
  const wasLive=root.hasAttribute("data-live");
  const live=reading.live()&&!print.matches;
  root.toggleAttribute("data-live",live);
  if(!live){
    shift=0;
    article.style.removeProperty("--scroll-shift");
    article.style.removeProperty("translate");
    document.body.style.removeProperty("--scroll-extra");
    trials.pause();
    for(const host of statements){host.removeAttribute("data-covered");host.tabIndex=0;}
    nav.pause();
    nav.drag.cancel();
    window.removeEventListener("resize",invalidate);
    coordinator.disconnect();
    resize.disconnect();
    if(wasLive&&!print.matches&&last&&!root.hasAttribute("data-fold")){
      passages[last.move]!.scrollIntoView({block:"center"});
    }
  }else{
    window.addEventListener("resize",invalidate);
    coordinator.connect();
    coordinator.invalidateGeometry();
    resize.observe(document.querySelector("#reading")!);
    for(const e of [root,...passages,...records])resize.observe(e);
  }
}
print.addEventListener("change",edition);
edition();
