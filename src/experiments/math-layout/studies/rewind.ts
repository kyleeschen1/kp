import {LayoutGap} from "../layout-values.ts";
import {splitMs} from "../lesson-time.ts";
import {timeline} from "../night/timeline.ts";
import {byMetrics,checkedPositions,sampleExchange,type Book,type Endpoints,type Packet} from "./exchanges.ts";
import {byBrowser} from "./measure-exchanges.ts";
import {stage} from "./rewind-ink.ts";
import "./rewind.css";

const names={prepared:"Prepared",endpoints:"Retained endpoints",browser:"Browser placements"};
type Method=keyof typeof names;
const methods=["prepared","endpoints","browser"] as const;
const copy=`<div class="rewind">
  <div class="controls">
    <button id="fold" aria-controls="sum" aria-expanded="true">Fold the sum</button>
    <label>Type size <select id="size"><option value="18">Small</option><option value="32" selected>Regular</option>
      <option value="44">Large</option></select></label>
    <a id="destination">Link here</a>
  </div>
  <div id="sum"></div>
  <p id="complete" role="img"></p>
  <div id="position"></div>
  <div class="controls">
    <button id="earlier">Previous exchange</button>
    <button id="later">Next exchange</button>
    <button id="jump">Go to 23</button>
    <button id="begin">Start</button>
  </div>
  <div class="controls line" id="routes"></div>
  <details class="line" id="cost"><summary>Work in this reading</summary>
    <p class="note" id="preparation"></p>
    <p class="note" id="samples"></p>
    <button id="refresh">Update counts</button>
    <button id="probe">Time 10,000 samples</button>
    <p id="speed" class="note" role="status"></p>
  </details>
  <p class="crosslink"><a href="passage.html?at=.64#replace">Try a return inside the article</a></p>
</div>`;

export async function openReading(){
  const params=new URLSearchParams(location.search);
  const method=methods.find(v=>v===(params.get("mode")??"prepared"));
  const size=params.get("size")??"32";
  if(!method||!["18","32","44"].includes(size))throw new LayoutGap("mode","Choose a listed method and type size.");
  const before=performance.now();
  let book:Book,positions:Endpoints|undefined;
  const stats={load:0,parse:0,layout:0,prepare:0,mount:0,reads:0,layouts:0,parses:0,placements:0};
  if(method==="prepared"){
    const {default:packet}=await import("virtual:kp-exchanges");
    stats.load=performance.now()-before;
    ({book,positions}=packet);
  }else{
    const {parseSum,measures}=await import("./build-exchanges.ts");
    const imported=performance.now();
    const source=parseSum();
    const read=performance.now();
    book=measures(source);
    stats.load=imported-before;stats.parse=read-imported;stats.parses++;
    stats.layout=performance.now()-read;stats.layouts++;
  }
  function place(type:number):Packet{
    const start=performance.now();
    if(method==="browser"){
      const layout=byBrowser(book,type);
      stats.reads+=layout.reads;positions=layout.positions;
    }else positions??=byMetrics(book);
    const checked=checkedPositions(book,positions);
    stats.prepare+=performance.now()-start;stats.placements++;
    return {book,positions:checked};
  }
  return {mount(root:HTMLElement){return reader(root,method,place(Number(size)),size);}};
  function reader(root:HTMLElement,mode:Method,initial:Packet,initialSize:string){
    const mounted=performance.now();
    root.innerHTML=copy;
    const q=(id:string)=>root.querySelector<HTMLElement>("#"+id)!;
    const field=root.querySelector<HTMLSelectElement>("#size")!,fold=q("fold");
    field.value=initialSize;
    const host=q("sum");
    host.style.fontSize=field.value+"px";
    const surface=stage(host,book);
    const {moves,orders,items}=book;
    const count=moves.length;
    const texts=orders.map(order=>order.map(id=>items[id]!.reading).join(" "));
    const links=methods.map(m=>{
      const a=q("routes").appendChild(document.createElement("a"));
      if(m===mode)a.setAttribute("aria-current","page");
      a.textContent=names[m];
      return {method:m,a};
    });
    const current=q("complete"),link=root.querySelector<HTMLAnchorElement>("#destination")!;
    const notes=q("preparation");
    let packet=initial,requested=0,drawn:number|undefined;
    let hidden=document.hidden;
    let sentence=-1;
    function annotate(){
      Object.assign(notes.dataset,stats);
      const f=(v:number)=>v.toFixed(2)+" ms";
      notes.textContent=`${names[mode]}. Module load ${f(stats.load)}. Read the source ${f(stats.parse)}. Typeset ${f(stats.layout)}. Prepare endpoints ${f(stats.prepare)}. Mount ${f(stats.mount)}. ${stats.reads} position reads.`;
    }
    function report(){
      const {samples,writes,changed}=surface.counts;
      const node=q("samples");
      Object.assign(node.dataset,surface.counts);
      node.textContent=`${samples} drawn frames · ${changed} changed groups · ${writes} SVG attribute writes. Counts include the opening position.`;
    }
    function address(m:Method){
      return "?"+new URLSearchParams({view:"rewind",mode:m,size:field.value,step:String(Math.round(requested*count*1000)),
        ...(host.hidden?{fold:"1"}:{})});
    }
    function show(){
      if(!host.hidden&&!hidden&&drawn!==requested){surface.paint(packet,requested);drawn=requested;}
    }
    function point(p:number){
      requested=p;
      show();
      const i=Math.floor(p*count+1e-12);
      if(i!==sentence){
        current.textContent=`After ${i} of ${count} exchanges`;
        current.setAttribute("aria-label",current.textContent+". "+texts[i]);
        sentence=i;
      }
      link.href=address(mode);
      for(const route of links)route.a.href=address(route.method);
    }
    function setFold(yes:boolean){
      host.hidden=yes;
      fold.setAttribute("aria-expanded",String(!yes));
      fold.textContent=yes?"Unfold the sum":"Fold the sum";
    }
    setFold(params.get("fold")==="1");
    const raw=params.get("step");
    if(raw!==null&&(!/^\d+$/.test(raw)||Number(raw)>count*1000))throw new LayoutGap("step","Choose a position in the 28 exchanges.");
    const control=timeline(q("position"),{id:"exchange",initial:raw!==null?Number(raw)/(count*1000):.125,
      readQuery:raw===null,label:"Reorder the terms",stops:orders.map((_,i)=>String(i)),durationMs:count*splitMs,
      reading:b=>{
        if(b>=count)return "The powers now run from seven down to zero.";
        const {left,right}=moves[Math.floor(b)]!;
        return "Move "+items[right]!.reading+" before "+items[left]!.reading+".";
      },paint:point});
    const jump=(i:number)=>{control.pause();control.seek(Math.min(count,Math.max(0,i))/count);};
    q("earlier").onclick=()=>jump(Math.ceil(requested*count-1e-12)-1);
    q("later").onclick=()=>jump(Math.floor(requested*count+1e-12)+1);
    q("begin").onclick=()=>jump(0);
    q("jump").onclick=()=>jump(23);
    fold.onclick=()=>{control.pause();setFold(!host.hidden);point(requested);};
    field.onchange=()=>{
      control.pause();
      if(mode==="browser"){packet=place(Number(field.value));drawn=undefined;}
      host.style.fontSize=field.value+"px";
      annotate();point(requested);
    };
    const details=root.querySelector<HTMLDetailsElement>("#cost")!;
    details.ontoggle=report;
    q("refresh").onclick=report;
    q("probe").onclick=()=>{
      control.pause();
      let sum=0;
      const start=performance.now();
      for(let i=0;i<10000;i++){
        const pose=sampleExchange(packet,((i*431)%1001)/1000);
        sum+=pose.points[i%items.length]!.x;
      }
      const ms=performance.now()-start;
      const speed=q("speed");
      speed.dataset["ms"]=String(ms);
      speed.textContent=`${ms.toFixed(2)} ms for positions only. Check sum ${sum.toFixed(2)}.`;
    };
    function visibility(){hidden=document.hidden;if(hidden)control.pause();else show();}
    document.addEventListener("visibilitychange",visibility);
    stats.mount=performance.now()-mounted;
    annotate();report();
    return {pause:control.pause,dispose(){
      control.dispose();document.removeEventListener("visibilitychange",visibility);
      for(const b of root.querySelectorAll("button"))b.onclick=null;
      field.onchange=null;details.ontoggle=null;
    }};
  }
}
