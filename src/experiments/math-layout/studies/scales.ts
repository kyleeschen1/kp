import {type Order} from "../course/composition.ts";
import {poseInk} from "../course/piece-ink.ts";
import {drawBox} from "../face/paint.ts";
import {mathML} from "../face/reading.ts";
import {LayoutGap} from "../layout-values.ts";
import {timeline} from "../night/timeline.ts";
import {prepareOrder,pinStep,shareStep,lensWindow,type Reading,type Poses} from "./shared-proof.ts";
import "./scales.css";

const template=`<div class="scales">
  <div class="controls">
    <select aria-label="Order" id="order"><option value="fg">First g, then f</option><option value="gf">First f, then g</option></select>
    <div class="mini" aria-hidden="true"></div>
    <span id="heading" class="note"></span>
    <button id="pin">Pin last equation</button>
  </div>
  <div class="pairing line">
    <section>
      <div class="controls"><h2>On the page</h2>
        <select id="size" aria-label="Page type size"><option value="26">Small</option><option value="34" selected>Regular</option><option value="46">Large</option></select>
      </div>
      <div class="whole frame"></div>
    </section>
    <section>
      <div class="controls"><h2>Follow</h2>
        <select aria-label="Follow an input" id="use"><option>First x</option><option selected>Second x</option></select>
        <select aria-label="Magnification" id="zoom"><option value="6">Wide</option><option value="4.1" selected>Close</option><option value="2.55">Closer</option></select>
      </div>
      <div class="lens frame"></div>
    </section>
  </div>
  <div id="live"></div>
  <details class="reason" open><summary>Why this step?</summary><p></p></details>
  <div class="pairing line">
    <section class="pinned">
      <h2>On paper</h2>
      <div class="fixed"></div>
      <p id="stamp" class="note" role="status"></p>
      <p class="note" id="difference"></p>
    </section>
    <section>
      <div class="controls"><h2>Replay separately</h2>
        <select id="speed" aria-label="Replay speed"><option value=".5">½×</option><option value="1">1×</option><option value="2">2×</option></select>
        <button id="match">Take this moment</button>
      </div>
      <div class="echo frame"></div>
      <div id="replay"></div>
      <details class="reason"><summary>The replay in words</summary><p></p></details>
    </section>
  </div>
  <details class="line"><summary>What is shared?</summary>
    <p class="note">One calculation places the ink for the small outline, the page and the close-up at each moment. The replay can go its own way. Only pinning again replaces the completed equation on paper.</p>
    <p class="note" id="samples"></p>
  </details>
  <p class="crosslink"><a href="passage.html?at=.64#replace">Return to the first copy in the article</a></p>
</div>`;

function literal(reading:Reading,p:number,host:HTMLElement){
  const {box,step,index,order}=pinStep(reading,p);
  host.replaceChildren();
  const {view}=drawBox(host,{...box,italic:0},step.reading);
  view.setAttribute("aria-hidden","true");
  const text=host.appendChild(document.createElement("span"));
  text.className="native";
  text.innerHTML=mathML(step.notation);
  host.dataset["order"]=order;
  host.dataset["index"]=String(index);
}

type Clock=ReturnType<typeof timeline>;

export function mount(root:HTMLElement){
  root.innerHTML=template;
  const q=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const field=(s:string)=>root.querySelector<HTMLSelectElement>("#"+s)!;
  const params=new URLSearchParams(location.search);
  const order=field("order"),zoom=field("zoom"),use=field("use"),speed=field("speed"),size=field("size");
  order.value=params.get("order")??"fg";
  const fixed=q(".fixed");
  let main:Clock,echo:Clock,current:Reading;

  function describe(){
    const {order:original,index}=fixed.dataset;
    const idx=Number(index);
    q("#stamp").textContent=(idx?"Saved after step "+idx+" of 2":"Starting expression")+" · "+(original==="fg"?"First g, then f":"First f, then g");
    q("#difference").textContent=original===current.order?
      "Rewind or change the order. This equation stays here.":"The saved equation belongs to the other order.";
  }
  function pin(p:number){literal(current,p,fixed);describe();}
  function load(order:Order,p?:number,replay=0){
    current=prepareOrder(order);
    const {plan,proof}=current;
    const panel=(selector:string)=>{
      const host=q("."+selector);
      host.replaceChildren();
      return poseInk(host,plan,proof.attention,selector+"/");
    };
    const page=panel("whole"),mini=panel("mini"),lens=panel("lens"),second=panel("echo");
    const lensView=root.querySelector<SVGSVGElement>(".lens svg")!;
    const aims=new Map([...lensView.querySelectorAll("path")].map(el=>[el.dataset["occurrence"],el]));
    let highlighted:SVGPathElement|undefined;
    function focus(poses:Poses){
      const {target,inside,viewBox}=lensWindow(current,poses,use.selectedIndex===1?1:0,Number(zoom.value));
      lensView.setAttribute("viewBox",viewBox);
      for(const [key,path] of aims)path.toggleAttribute("data-outside",!key||!inside.has(key));
      const selected=aims.get(target.key);
      if(highlighted!==selected){
        highlighted?.classList.remove("target");
        selected?.classList.add("target");
        highlighted=selected;
      }
    }
    const shared=shareStep(plan,[page,mini,lens,focus]);
    const independent=shareStep(plan,[second]);
    const count=q("#samples");
    function report(){
      const n=shared.samples(),m=independent.samples();
      count.dataset["main"]=String(n);count.dataset["replay"]=String(m);
      if(count.parentElement?.hasAttribute("open"))
        count.textContent=`Page samples ${n} · Synchronized projections ${n*3} · Replay samples ${m}`;
    }
    const reason=q(".reason p"),other=q("#replay + .reason p");
    function player(live:boolean,start:number|undefined){
      const scale=live?1:Number(speed.value);
      const intervalsMs=proof.moves.map(m=>m.ms/scale);
      const label=live?"Main composition":"Separate replay";
      let last=-1;
      const at=(b:number)=>Number.isInteger(b)?proof.steps[b]!.reading:
        b<1?"Put the inner call into the outer rule.":"Use the formula for the inner call.";
      return timeline(q(live?"#live":"#replay"),{
        id:proof.id+(live?".live":".echo"),label,readQuery:live&&start===undefined,initial:start??.32,
        durationMs:intervalsMs.reduce((a,b)=>a+b,0),intervalsMs,stops:proof.steps.map(s=>s.name),reading:at,
        paint(t){
          (live?shared:independent).seek(t);
          const i=Math.ceil(t*2);
          if(last!==i){
            const step=proof.steps[i]!;
            (live?reason:other).textContent=step.explain;
            if(live)q("#heading").textContent=step.name+" · "+i+" of 2";
            last=i;
          }
          report();
        }});
    }
    main=player(true,p);
    echo=player(false,replay);
    speed.onchange=()=>{
      const t=echo.position();echo.dispose();echo=player(false,t);
    };
    zoom.onchange=use.onchange=()=>focus(shared.frame()!);
    (count.parentElement as HTMLDetailsElement).ontoggle=report;
    if(!fixed.hasChildNodes())pin(main.position());else describe();
  }
  function replace(first:boolean){
    const next=order.value;
    if(next!=="fg"&&next!=="gf")throw new LayoutGap("order","Choose one of the two compositions.");
    if(!first){main.dispose();echo.dispose();}
    load(next,first?undefined:0);
  }
  const sizePage=()=>q(".whole").style.fontSize=size.value+"px";
  replace(true);
  sizePage();
  size.onchange=sizePage;
  q("#pin").onclick=()=>pin(main.position());
  q("#match").onclick=()=>{echo.pause();echo.seek(main.position());};
  order.onchange=()=>replace(false);
  function pause(){main.pause();echo.pause();}
  return {pause,dispose(){
    main.dispose();echo.dispose();
    for(const field of [order,zoom,use,speed,size])field.onchange=null;
    q("#pin").onclick=q("#match").onclick=null;
    q("#samples").parentElement!.ontoggle=null;
  }};
}
