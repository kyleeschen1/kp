import {KpTutorialPageScrollCoordinator} from "../../../tutorial/kp-tutorial-page-scroll-coordinator.ts";
import {projectEquationRail} from "../../../reader/runtime/equation-rail-presentation.ts";
import {orders} from "../course/composition.ts";
import {pieceTracks} from "../course/piece-tracks.ts";
import {retainedInk} from "../course/piece-ink.ts";
import {stageAt,smooth} from "./corridor.ts";
import {pageGeometry,type Geometry} from "./geometry.ts";

const root=document.querySelector<HTMLElement>("#argument")!;
const records=Array.from(root.querySelectorAll<HTMLElement>("[data-state]"));
const passages=Array.from(root.querySelectorAll<HTMLElement>("[data-move]"));
const proof=orders.fg.proof;
const plan=pieceTracks(proof);
const underlay=document.createElement("div");
underlay.className="underlay";
underlay.setAttribute("aria-hidden","true");
const ink=retainedInk(underlay,plan,proof.attention,"work/");
const rail=document.createElement("div");
rail.className="energy-derivation-rail";
rail.setAttribute("aria-hidden","true");
const stops=records.map(()=>document.createElement("span"));
rail.append(...stops);
root.append(underlay,rail);
root.classList.add("energy-derivation");
root.dataset["railRefinement"]="true";
let geometry:Geometry;

function measure(){
  geometry=pageGeometry(root,records,passages);
  const {centers,top,spans}=geometry;
  rail.style.top=(centers[0]!-top)+"px";
  rail.style.height=(centers.at(-1)!-centers[0]!)+"px";
  stops.forEach((stop,i)=>stop.style.top=(centers[i]!-centers[0]!)+"px");
  return spans.map(({corridor},i)=>({id:String(i),passageId:passages[i]!.id,blockId:records[i]!.id,
    corridor,anchor:records[i]!}));
}

const offsets=plan.states.map(({box})=>(box.rise-box.depth-plan.rise+plan.depth)/2);
function paint(move:number,travel:number){
  const {spans,top,centers}=geometry,s=spans[move]!;
  const {progress,phase,visibility,y}=stageAt(s,travel);
  const position=(move+progress)/spans.length;
  const offset=offsets[move]!+(offsets[move+1]!-offsets[move]!)*smooth(progress);
  underlay.style.setProperty("--position",`calc(${y-top}px + ${offset}em)`);
  underlay.style.setProperty("--visibility",String(visibility));
  root.dataset["phase"]=phase;
  root.dataset["at"]=String(position);
  root.dataset["moveIndex"]=String(move);
  root.dataset["travel"]=String(travel);
  ink(position);
  records.forEach((el,i)=>{
    const presence=(i===move||i===move+1)&&phase!=="record"?smooth(Math.abs(centers[i]!-y)/s.em-1.5):1;
    el.style.setProperty("--presence",String(presence));
  });
  projectEquationRail({root,rail,centers,stops,passages,move,progress:travel});
}

const coordinator=new KpTutorialPageScrollCoordinator(window,measure,projection=>{
  const active=projection.blocks.find(b=>b.ownsScroll);
  if(active)paint(Number(active.id),active.travel);
});
const resize=new ResizeObserver(()=>coordinator.invalidateGeometry());
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
function edition(){
  root.toggleAttribute("data-live",!reduce.matches);
  if(reduce.matches){
    coordinator.disconnect();
    resize.disconnect();
  }else{
    coordinator.connect();
    coordinator.invalidateGeometry();
    resize.observe(document.querySelector("#reading")!);
    for(const e of [root,...passages,...records])resize.observe(e);
  }
}
reduce.addEventListener("change",edition);
edition();
