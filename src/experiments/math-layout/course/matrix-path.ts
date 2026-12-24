import { timeline } from "../night/timeline.ts";
import { number } from "../night/dom.ts";
import { action,inputs,measures,pair,type MatrixScene } from "./matrix-action.ts";
import { plane } from "./matrix-plane.ts";
import { notationView } from "./notation-view.ts";
import "./matrix-path.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="matrix-path">
    <div class="controls panel">
      <select id="map" aria-label="Linear map">
        <option value="shear">Shear and undo</option><option value="collapse">Collapse to a line</option>
      </select>
      <select id="input" aria-label="Input vector"></select>
      <select id="follow" aria-label="Follow a role">
        <option value="auto">Follow the steps</option>
        <option value="row0">First row</option><option value="row1">Second row</option>
        <option value="column0">First column</option><option value="column1">Second column</option>
      </select>
      <a id="save">Link to this instant</a>
    </div>
    <div class="pairing">
      <section class="panel">
        <h2 id="direction"></h2>
        <div id="operation"></div>
        <div id="calculation"></div>
        <p id="pairing"></p>
        <p class="note">Select a row in the matrix or a weight in the input vector.</p>
      </section>
      <figure class="panel">
        <div id="plane"></div>
        <figcaption><p id="vector"></p><p class="note" id="basis"></p></figcaption>
      </figure>
    </div>
    <div id="play"></div>
    <div class="lesson-note"><p id="why"></p>
      <p class="note">The grid shows a continuous path between the exact maps. Its unit directions track the original axes throughout the trip.</p>
      <div class="controls line"><a href="?view=shelf&id=matrix.inverse">Read the inverse definition</a>
        <a href="?view=lines&at=375">Regroup a larger product</a></div>
    </div>
  </section>`;
  const q=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
  const menu=(id:string)=>root.querySelector<HTMLSelectElement>("#"+id)!;
  const map=menu("map"),input=menu("input"),follow=menu("follow");
  const params=new URLSearchParams(location.search),controller=new AbortController(),signal=controller.signal;
  for(const [id,label] of inputs)input.add(new Option(label,id));
  map.value=params.get("map")??"shear";input.value=params.get("input")??(map.value==="collapse"?"one":"example");
  follow.value=params.get("follow")??"auto";

  let scene:MatrixScene,clock:ReturnType<typeof timeline>,paint:(p:number)=>void;
  let operation:ReturnType<typeof notationView>,current:MatrixScene["forward"];
  function load(initial=false){
    if(!initial)clock.dispose();
    scene=action(map.value,input.value);
    const {forward,inverse,alternate}=scene;
    const draw=plane(q("plane"),scene);
    const steps=["Input","Row 1","Row 2","Apply",inverse?"Undo":"Compare"];
    const notes=[
      "Start with "+pair(scene.input)+". The shaded parallelogram starts as a unit square. Its two sides show where the original horizontal and vertical unit vectors go.",
      "Pair the first row with the entries of the input. The result is the horizontal component "+number(forward.output[0])+".",
      "The second row produces the vertical component "+number(forward.output[1])+". The two components together give "+pair(forward.output)+".",
      inverse?"The first unit vector stays put. The vertical unit vector tips right. Each unit of height adds one unit to the horizontal coordinate.":
        "The area first increases slightly along this path, then vanishes. Both unit directions land on (1, 2). The square becomes a segment and the plane maps to a line.",
      inverse?"The inverse subtracts the height from the horizontal coordinate. Applying it to the two columns returns both original unit directions.":
        `The ring moves the input along (1, −1). Both ${pair(scene.input)} and ${pair(alternate)} give ${pair(forward.output)}. No function of that output alone can recover the input.`
    ];
    let previous="",step=-1;
    paint=p=>{
      const frame=scene.sample(p,follow.value);
      draw(frame);
      const {focus,giving}=frame;
      const key=giving.id+focus;
      if(previous!==key){
        previous=key;
        if(giving!==current){
          current=giving;
          q("operation").replaceChildren();
          operation=notationView(q("operation"),giving.expression);
          operation.holder.classList.add("interactive");
          q("direction").textContent=frame.returning?"Apply the inverse to the result":"Apply the matrix to the input";
        }
        operation.focus(focus);
        const {math,text}=giving.describe(focus);
        q("calculation").replaceChildren();
        notationView(q("calculation"),math);
        q("pairing").textContent=text+(focus.startsWith("row")?" The small circle marks the target coordinate.":" The small circle marks this column’s endpoint.");
      }
      if(step!==frame.step){step=frame.step;q("why").textContent=notes[step]!;}
      q("vector").textContent="Vector now "+pair(frame.vector)+(frame.other&&frame.last>0?" · Other input "+pair(frame.other):"");
      q("basis").textContent="Unit directions "+pair(frame.e1)+" and "+pair(frame.e2)+" · Area "+number(frame.area);
      q("save").setAttribute("href","?"+new URLSearchParams({view:"matrix-path",map:map.value,input:input.value,
        follow:follow.value,at:String(Math.round(1000*p))}));
    };
    clock=timeline(q("play"),{id:"matrix."+map.value,label:"Follow the map",stops:steps,...initial?{}:{readQuery:false},
      durationMs:measures.reduce((a,b)=>a+b),intervalsMs:measures,
      reading:beat=>beat<.5?"Inspect the input vector.":beat<1.5?"Read the first component.":beat<2.5?"Read the second component.":
        beat<3.5?"Apply the transformation.":inverse?"Undo the shear.":"Change the input without changing the output.",paint});
  }
  load(true);
  for(const field of [input,map])field.addEventListener("change",()=>load(),{signal});
  follow.addEventListener("change",()=>{clock.pause();paint(clock.position());},{signal});
  q("operation").addEventListener("click",e=>{
    const id=operation.pick(e.target);
    if(!id)return;
    clock.pause();follow.value=current.inspect(id);paint(clock.position());
  },{signal});
  return {pause(){clock.pause();},dispose(){controller.abort();clock.dispose();}};
}
