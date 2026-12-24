import {LayoutGap} from "../layout-values.ts";
import {orders} from "../course/composition.ts";
import {timeline} from "../night/timeline.ts";
import {methods,specimen} from "./sharing.ts";
import {instances} from "./instances.ts";
import "./use.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="sharing">
    <div class="controls">
      <select aria-label="Content" id="unit"><option value="glyph">One x</option>
        <option value="expression">An exponent with an exponent</option><option value="scene">Two uses of g</option></select>
      <select aria-label="Drawing method" id="method"><option value="all">Compare all three</option>
        <option value="paths">Retained paths</option><option value="glyphs">Shared glyphs</option>
        <option value="symbol">Shared scene</option></select>
      <label>Copies <select id="copies"><option>2</option><option>16</option><option>64</option></select></label>
      <label><input type="checkbox" id="crop"> Crop first copy</label>
    </div>
    <div id="use-time"></div>
    <p class="note" role="status" id="picked"></p>
    <div id="samples"></div>
    <p class="note">A thin line marks the fixed copy at the middle step. Press Enter on a drawing to select each visible mark. Cropping tests the left half in isolation and can cut through a glyph.</p>
    <p class="crosslink"><a href="?view=scales&at=320">Magnify a single letter during the move</a></p>
  </div>`;
  const q=(s:string)=>root.querySelector<HTMLElement>("#"+s)!;
  const unit=root.querySelector<HTMLSelectElement>("#unit")!,method=root.querySelector<HTMLSelectElement>("#method")!;
  const count=root.querySelector<HTMLSelectElement>("#copies")!,crop=root.querySelector<HTMLInputElement>("#crop")!;
  const query=new URLSearchParams(location.search);
  unit.value=query.get("unit")??"scene";
  count.value=query.get("copies")??"2";
  method.value=query.get("method")??"all";
  let panels:ReturnType<typeof instances>[]=[];
  const say=(text:string)=>q("picked").textContent=text;
  const host=q("samples");
  let selected:ReturnType<typeof specimen>;
  let last:number|undefined;
  const time=q("use-time");
  function paint(p:number){
    if(last===p)return;
    last=p;
    const frame=selected.drawing.sample(p);
    for(const panel of panels)panel.show(frame,p);
  }
  function prepare(){
    const type=unit.value,n=Number(count.value);
    const chosen=methods.filter(m=>method.value==="all"||m===method.value);
    if(!chosen.length||![2,16,64].includes(n)||type!=="glyph"&&type!=="scene"&&type!=="expression")
      throw new LayoutGap("copies","Choose a supported drawing, one method or all and 2, 16 or 64 copies.");
    const started=performance.now();
    selected=specimen(type);
    const fixed=selected.drawing.sample(.5);
    host.dataset["prepare"]=String(performance.now()-started);
    host.dataset["unit"]=type;
    host.dataset["copies"]=String(n);
    host.dataset["single"]=String(chosen.length===1);
    host.style.setProperty("--n",String(n===2?1:Math.sqrt(n)));
    time.hidden=type!=="scene";
    panels=chosen.map(m=>instances(host,selected,m,n,fixed,say));
    for(const panel of panels)panel.crop(crop.checked);
    say(type==="expression"?"Select each x to compare the actual outlines.":"Select a mark. Its neighbors keep their own ink.");
  }
  prepare();
  const intervalsMs=orders.fg.proof.moves.map(m=>m.ms);
  const control=timeline(time,{id:"copies",initial:.5,stops:["Compose","Repeat","Replace"],label:"Move the linked copies",
    reading:b=>selected.describe(b/2),paint,intervalsMs,durationMs:intervalsMs.reduce((a,b)=>a+b,0)});
  const clear=()=>{for(const panel of panels)panel.dispose();last=undefined;};
  unit.onchange=count.onchange=method.onchange=()=>{
    control.pause();
    clear();prepare();
    control.seek(control.position());
  };
  crop.onchange=()=>{
    for(const panel of panels)panel.crop(crop.checked);
    say(crop.checked?"The first copy is clipped at its midpoint.":"All copies are fully in view.");
  };
  return {pause:control.pause,dispose(){
    control.dispose();clear();
    unit.onchange=count.onchange=method.onchange=crop.onchange=null;
  }};
}
