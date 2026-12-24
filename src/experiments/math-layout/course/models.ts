import { LayoutGap } from "../layout-values.ts";
import { svg,number } from "../night/dom.ts";
import { marketGraph } from "../night/market-graph.ts";
import { conditions,profiles,type Shock } from "../night/market-model.ts";
import { timeline } from "../night/timeline.ts";
import { readTables,type Context } from "./reference-reader.ts";
import { dynamics,evolution } from "./dynamics-table.ts";
import { markets,scenario } from "./market-reference.ts";
import { decimal } from "./spring-run.ts";
import { horizon } from "./orbit.ts";
import "./models.css";

const progress=(params:URLSearchParams)=>decimal(params,"at",0,0,1000,1)/1000;
const address=(v:number)=>String(Math.round(v*1000));

function motion({host,signal,save,params}:Context){
  host.innerHTML=`<h2>What can change when the starting value stays fixed?</h2>
    <div class="pairing">
      <div id="history"></div>
      <div class="detail">
        <div class="controls"><label for="rate">Rate r = <output></output> per second</label>
          <input type="range" min=".5" max="2.5" step=".1" id="rate"></div>
        <p id="active"></p><p id="compare"></p>
        <p class="note">Change the rate at a fixed instant, or run the clock at a fixed rate. For the oscillators r gives the natural angular frequency.</p>
      </div>
    </div><div id="time"></div>`;
  const q=(id:string)=>host.querySelector<HTMLElement>("#"+id)!;
  const rate=host.querySelector("input")!;
  rate.value=String(decimal(params,"rate",2,.5,2.5,.1));
  const plane=svg(q("history"),"svg",{viewBox:"0 0 460 310",role:"img"});
  const px=(t:number)=>40+t*48,py=(y:number)=>190-80*y;
  svg(plane,"path",{class:"axes",d:"M40 9V288M40 190H440"});
  for(const t of [2,4,6,8])svg(plane,"text",{x:px(t),y:212,"text-anchor":"middle"},String(t));
  for(const y of [-1,0,1,2])svg(plane,"text",{x:29,y:py(y)+5,"text-anchor":"end"},number(y));
  svg(plane,"text",{x:43,y:17},"y");
  svg(plane,"text",{x:420,y:290,"text-anchor":"end"},"Seconds");
  const guide=svg(plane,"path",{class:"cursor"});
  const make=(kind:string)=>({path:svg(plane,"path",{class:kind}),dot:svg(plane,"circle",{class:kind,r:kind==="main"?5:8})});
  const second=make("other"),first=make("main");
  let current="free",pinned="",p=0;
  let active=evolution(current,rate.valueAsNumber),other:typeof active|undefined;
  function position(v:number){
    p=v;
    const t=p*horizon;
    guide.setAttribute("d",`M${px(t)} 28V272`);
    function read(curve:typeof active,dot:SVGCircleElement){
      const point=curve.at(t);
      dot.setAttribute("cx",String(px(t)));dot.setAttribute("cy",String(py(point.y)));
      return `${curve.law.name} · y ≈ ${number(point.y,4)}, slope ≈ ${number(point.v,4)}.`;
    }
    const a=q("active"),b=q("compare");
    a.textContent="Solid curve · "+read(active,first.dot);
    b.textContent=other?"Dashed curve · "+read(other,second.dot):"";
    plane.setAttribute("aria-label",`${number(t,3)} seconds. ${a.textContent} ${b.textContent}`);
    save();
  }
  function draw(){
    const r=rate.valueAsNumber;
    host.querySelector("output")!.textContent=number(r);
    active=evolution(current,r);
    other=pinned?evolution(pinned,r):undefined;
    function curve(path:SVGPathElement,fn:typeof active){
      const samples=Array.from({length:401},(_,i)=>{
        const t=i*horizon/400;
        return px(t)+" "+py(fn.at(t).y);
      });
      path.setAttribute("d","M"+samples.join("L"));
    }
    curve(first.path,active);
    second.dot.setAttribute("visibility",other?"visible":"hidden");
    if(other)curve(second.path,other);
    else second.path.removeAttribute("d");
    position(p);
  }
  const player=timeline(q("time"),{readQuery:false,initial:progress(params),id:"ode-table",durationMs:horizon*1000,
    continuousTime:true,stops:["0 s","2 s","4 s","6 s","8 s"],label:"Seconds since release",
    reading:beat=>number(beat*2,3)+(beat===.5?" second":" seconds"),paint:position});
  rate.addEventListener("input",()=>{player.pause();draw();},{signal});
  return {select(id:string,pin:string){player.pause();current=id;pinned=pin===id?"":pin;draw();},
    state:()=>({rate:rate.value,at:address(p)}),pause:player.pause,dispose:player.dispose};
}

function prices({host,save,signal,params}:Context){
  host.innerHTML=`<h2>Who absorbs the increase?</h2>
    <div class="pairing">
      <figure><div id="outcome" role="img"></div><figcaption id="legend"></figcaption></figure>
      <div class="detail">
        <div class="controls"><label>Increase <select id="change">
          <option value="cost">Marginal cost</option><option value="demand">Demand intercept</option>
        </select></label></div>
        <p id="given"></p><p id="active"></p><p id="compare"></p>
        <p class="note" id="guide"></p>
      </div>
    </div><div id="time"></div>`;
  const q=(id:string)=>host.querySelector<HTMLElement>("#"+id)!;
  const change=host.querySelector("select")!;
  change.value=params.get("shock")??"cost";
  function shock():Shock{
    if(change.value==="cost"||change.value==="demand")return change.value;
    throw new LayoutGap("shock","Choose marginal cost or the demand intercept.");
  }
  const graph=marketGraph(q("outcome"));
  let current="monopoly",pinned="",p=0;
  function render(v:number){
    p=v;
    const parameter=shock(),s=conditions(parameter,p);
    const a=scenario(current,parameter,p),b=pinned?scenario(pinned,parameter,p):null;
    const comparable=a.current.kind==="computed",pair=b?.current.kind==="computed";
    graph(a.current,b?.current??null);
    const unavailable=!comparable&&!pair;
    q("time").hidden=unavailable;
    change.disabled=unavailable;
    q("given").textContent=unavailable?"":`For homogeneous goods · P = ${number(s.A)} − Q, marginal cost ${number(s.m)}.`;
    q("active").textContent=profiles[a.current.game].name+" · "+a.text;
    q("compare").textContent=b?profiles[b.current.game].name+" · "+b.text:"";
    q("guide").textContent=profiles[a.current.game].change;
    q("legend").textContent=comparable?"Solid point · "+profiles[a.current.game].name+
      (pair?". Ring · "+profiles[b.current.game].name:"")+
      ". MC marks marginal cost."+(current==="monopoly"?" MR marks marginal revenue.":""):
      "How much would buyers switch if just one seller raised its price? A common demand curve cannot answer that.";
    save();
  }
  const player=timeline(q("time"),{readQuery:false,initial:progress(params),id:"price-shift",durationMs:3100,
    stops:["No change","+3"],label:"Change one assumption",paint:render,
    reading:b=>(shock()==="cost"?"Marginal cost":"Demand intercept")+" + "+number(Math.round(30*b)/10)});
  change.addEventListener("change",()=>{player.pause();player.seek(0);render(0);},{signal});
  return {select(id:string,pin:string){player.pause();current=id;pinned=pin===id?"":pin;render(p);},
    state:()=>({shock:shock(),at:address(p)}),pause:player.pause,dispose:player.dispose};
}

export function mount(root:HTMLElement){
  return readTables(root,"models",[
    {label:"Markets",table:markets,start:"monopoly",study:prices,
      note:"Compare one period. The first four rows use identical goods, P = A − Q, constant marginal cost m, zero fixed cost and no capacity limits. Duopolists choose simultaneously."},
    {label:"Differential equations",table:dynamics,start:"critical",study:motion,
      note:"Start at y = 1 with a positive rate r. Each second-order system starts from rest. Compare y and its slope on a single clock."}
  ]);
}
