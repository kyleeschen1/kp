import {createKpReaderSemanticFocusService} from "../../../reader/runtime/semantic-focus.ts";
import {notationView} from "../course/notation-view.ts";
import {ink} from "../face/box.ts";
import {splitMs} from "../lesson-time.ts";
import {svg} from "../night/dom.ts";
import {notation} from "../night/indexed-sum.ts";
import {timeline} from "../night/timeline.ts";
import {indices,sum,tugPose,type Index,type Treatment} from "./tug-model.ts";
import "./tug.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="tug">
    <div class="controls treatments"><button>One nudge</button><button>Pull by hand</button><button>Still outline</button></div>
    <div class="pairing line">
      <div><h3>The rule</h3><div class="rule-sum"></div></div>
      <div><h3>Row 2 with three columns</h3><div class="expansion"></div></div>
    </div>
    <div class="linked-reading">Keep <button data-key="i"><span>i · the row</span></button> fixed.
      Advance <button data-key="j"><span>j · the column</span></button> and the vector position together.</div>
    <p class="lesson-note" role="status"></p>
    <div class="strip"></div>
    <p class="note tip"></p>
    <div class="pairing line">
      <div><h3>A separate problem</h3>
      <p class="note">The names here have their own scope. This sum belongs to another matrix.</p></div>
      <div class="independent"></div>
    </div>
    <p class="crosslink"><a href="night.html?view=indices">Try renaming j, or compute all three products</a></p>
  </section>`;
  const at=(selector:string)=>root.querySelector<HTMLElement>(selector)!;
  const {sum:rule,expansion}=notation(sum,false);
  const media=matchMedia("(prefers-reduced-motion: reduce)");
  const controls=[...root.querySelectorAll<HTMLButtonElement>(".treatments button")];
  const treatments:Treatment[]=["nudge","pull","still"];
  const focus=createKpReaderSemanticFocusService(["i","j"]);
  focus.set("story",["j"]);
  const abort=new AbortController(),{signal}=abort;
  const actors:((selected:readonly string[],dy:number)=>void)[]=[];
  let drag:{element:Element;pointer:number;start:number}|undefined;
  let p=0,pull=0,mode:Treatment="nudge";
  const selected=():Index=>focus.getSnapshot().objectRefs[0]==="i"?"i":"j";
  function release(){
    const previous=drag;
    drag=undefined;
    pull=0;
    if(previous?.element.hasPointerCapture(previous.pointer))previous.element.releasePointerCapture(previous.pointer);
  }
  function paint(){
    const {stage,still,displacement}=tugPose(selected(),p,mode,pull,media.matches);
    root.dataset["treatment"]=still?"still":mode;
    actors.forEach(render=>render(stage.focusRefs,displacement));
    controls.forEach((node,i)=>{
      node.disabled=media.matches&&i!==2;
      node.setAttribute("aria-pressed",String(treatments[i]===(still?"still":mode)));
    });
    const status=at('[role="status"]');
    if(status.textContent!==stage.cue)status.textContent=stage.cue;
    const tip=at(".tip");
    const message=still?"Select i or j to outline each use. The other problem stays independent.":
      "Pull an index up or down, or hold ↑ or ↓ on a word button. Release to return to this exact instant.";
    if(tip.textContent!==message)tip.textContent=message;
    at(".strip").hidden=mode!=="nudge"||still;
  }
  const cancel=()=>{release();paint();};
  function pick(index:Index,keyboard:boolean){
    player.pause();
    release();
    focus.clear(keyboard?"pointer":"keyboard");
    focus.set(keyboard?"keyboard":"pointer",[index]);
    paint();
  }
  function target(node:SVGRectElement|HTMLButtonElement,index:Index){
    node.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      pick(index,false);
      if(media.matches||mode==="still")return;
      node.setPointerCapture(e.pointerId);
      drag={element:node,pointer:e.pointerId,start:e.clientY};
    };
    node.onpointermove=e=>{
      if(!drag||drag.pointer!==e.pointerId)return;
      pull=(e.clientY-drag.start)/32;
      paint();
    };
    node.onlostpointercapture=node.onpointercancel=node.onpointerup=e=>{
      if(drag?.pointer===e.pointerId&&drag.element===node)cancel();
    };
    if(node instanceof HTMLButtonElement){
      node.onclick=e=>{if(!e.detail)pick(index,true);};
      node.onkeydown=e=>{
        if(e.key!=="ArrowUp"&&e.key!=="ArrowDown")return;
        e.preventDefault();
        if(!e.repeat)pick(index,true);
        pull=e.key==="ArrowUp"?-.12:.12;
        paint();
      };
      node.onkeyup=e=>{if(e.key==="ArrowUp"||e.key==="ArrowDown")cancel();};
      node.onblur=()=>{if(!drag)cancel();};
    }
  }
  for(const [host,formula] of [[".rule-sum",rule],[".expansion",expansion]] as const){
    const {view,box,paths}=notationView(at(host),formula);
    for(const [k,mark] of box.marks.entries()){
      const key=mark.occurrence;
      const index=indices.i.refs.has(key)?"i":indices.j.refs.has(key)?"j":undefined;
      if(!index)continue;
      const b=ink(mark);
      const path=paths[k]!;
      const group=svg(view,"g",{"data-follow":key});
      group.append(path);
      // The untransformed hit area stays under the cursor even at peak lift.
      const rect=svg(view,"rect",{x:b.left-.032,y:b.top-.08,width:b.right-b.left+.064,
        height:b.bottom-b.top+.16,rx:.05,fill:"transparent","data-hit":key});
      target(rect,index);
      actors.push((selected,dy)=>{
        const on=selected.includes(key);
        group.setAttribute("transform","translate(0 "+(on?dy:0)+")");
        path.classList.toggle("chosen",on);
        rect.classList.toggle("linked",on);
      });
    }
  }
  for(const index of ["i","j"] as const){
    const word=root.querySelector<HTMLButtonElement>(`[data-key="${index}"]`)!;
    target(word,index);
    actors.push((selected,dy)=>{
      const on=selected.includes(indices[index].prose);
      word.setAttribute("aria-pressed",String(on));
      word.querySelector("span")!.style.transform="translateY("+(on?dy*1.6:0)+"em)";
    });
  }
  notationView(at(".independent"),{row:[{base:"z",sub:"i"},"=",{sumFrom:"j=1",to:"m"},{base:"b",sub:"ij"}]});
  const player=timeline(at(".strip"),{id:"tug",label:"One shared movement",durationMs:splitMs,
    stops:["At rest","Inspect"],reading:beat=>beat===0?"Watch both subscripts.":beat===1?"Each pair agrees.":"One shared lift.",
    paint:progress=>{release();p=progress;paint();}});
  controls.forEach((btn,k)=>btn.onclick=()=>{player.pause();mode=treatments[k]!;cancel();});
  window.addEventListener("blur",cancel,{signal});
  document.addEventListener("visibilitychange",cancel,{signal});
  document.addEventListener("keydown",e=>{if(e.key==="Escape")cancel();},{signal});
  media.addEventListener("change",cancel,{signal});
  return {pause(){player.pause();cancel();},dispose(){
    abort.abort();release();player.dispose();focus.dispose();
    root.querySelectorAll<HTMLButtonElement|SVGRectElement>(".tug button,.tug rect").forEach(node=>{
      node.onclick=node.onpointerdown=node.onpointermove=node.onlostpointercapture=node.onpointercancel=
        node.onpointerup=node.onkeydown=node.onkeyup=node.onblur=null;
    });
    delete root.dataset["treatment"];
  }};
}
