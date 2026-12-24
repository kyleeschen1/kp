import "katex/dist/katex.css";
import { areaDurations, areaStops, height, strip } from "./area-model.ts";
import { number, svg } from "../night/dom.ts";
import { timeline } from "../night/timeline.ts";
import { layout } from "../layout.ts";
import { draw } from "../slot-player.ts";
import type { Notation } from "../cases.ts";
import "./area.css";

const X=(t:number)=>38+112*t, Y=(f:number)=>288-f*76;
const points=(a:number,b:number)=>Array.from({length:121},(_,i)=>{
  const t=a+(b-a)*i/120;
  return X(t)+" "+Y(height(t));
}).join(" L");
const between=(a:number,b:number)=>`M${X(a)} ${Y(0)} L${points(a,b)} L${X(b)} ${Y(0)}Z`;
const kernel=(x:string):Notation=>({root:{row:["1+",{base:{parentheses:x+"-1"},sup:"2"}]}});
const equation:Notation={row:["F(b)=",{operator:"int",lower:"0",upper:"b"},kernel("t"),{space:"thin"},"dt"]};
const derivative:Notation={row:["F′(b)=",kernel("b")]};
const explain={
  area:"F(b) is the area from 0 to b. Its units are height times width. Moving b changes that area.",
  b:"The same b is the input to F, the upper bound and the right edge of the shaded region. Move the handle to change all three.",
  t:"The t inside the square root names each position as we integrate. You could replace both occurrences with u without changing F.",
  root:"At position t the curve has height √(1 + (t − 1)²). Its smallest value is 1, at t = 1."
};
type Focus=keyof typeof explain;

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="accumulation pairing">
    <section class="panel">
      <div class="formula" id="definition" role="img" aria-label="F of b equals the integral from zero to b of square root of one plus t minus one squared with respect to t."></div>
      <div class="controls terms" aria-label="Inspect the formula">
        <button data-term="area">Area F</button><button data-term="b">Bound b</button>
        <button data-term="t">Variable t</button><button data-term="root">Root</button>
      </div>
      <p id="meaning"></p>
      <p class="inputs"><label for="bound">b = <output for="bound"></output></label>
        <input id="bound" type="range" min=".75" max="3.25" step=".01" value="2.3"></p>
      <label><input type="checkbox" id="side"> Approach from the left</label>
    </section>
    <figure class="panel">
      <div id="curve"></div>
      <figcaption><span id="amount"></span><span id="here"></span></figcaption>
    </figure>
  </div>
  <section class="derive">
    <div id="ratio" class="formula"></div>
    <div id="conclusion" class="formula" role="img" aria-label="F prime of b equals square root of 1 plus (b minus 1) squared."></div>
    <div id="walk"></div>
    <p class="lesson-note" id="why"></p>
  </section>
  <p class="crosslink"><a href="./?set=mixed#moving-bound">Compare this integral in all three renderers</a></p>`;
  const at=(selector:string)=>root.querySelector<HTMLElement>(selector)!;
  const bound=root.querySelector<HTMLInputElement>("#bound")!,side=root.querySelector<HTMLInputElement>("#side")!;
  const formula=draw(layout(equation));
  at("#definition").append(formula);
  at("#conclusion").append(draw(layout(derivative)));
  const plot=svg(at("#curve"),"svg",{viewBox:"0 0 520 330",role:"img"});
  const gradient=svg(svg(plot,"defs"),"linearGradient",{id:"area-fill",x1:0,y1:0,x2:0,y2:1});
  for(const [offset,color,opacity] of [[0,"#ef936d",.8],[1,"#f6d9a7",.45]] as const)
    svg(gradient,"stop",{offset,"stop-color":color,"stop-opacity":opacity});
  const region=svg(plot,"path",{fill:"url(#area-fill)",stroke:"#df7047","stroke-width":1.5});
  const addition=svg(plot,"path",{fill:"var(--accent)","fill-opacity":.65,stroke:"var(--accent)","stroke-width":1.5});
  const rectangle=svg(plot,"rect",{class:"mean"});
  svg(plot,"path",{class:"axes",d:"M38 17 V288 H500"});
  for(const t of [0,1,2,3,4]){
    svg(plot,"path",{class:"axes",d:`M${X(t)} 288 v5`});
    svg(plot,"text",{x:X(t),y:314},String(t));
  }
  for(const v of [1,2,3])svg(plot,"text",{x:20,y:Y(v)+5},String(v));
  const curve=svg(plot,"path",{d:"M"+points(0,4),class:"line-plot"});
  const edge=svg(plot,"line",{class:"guide",y1:Y(0)});
  const mark=svg(plot,"circle",{r:6,fill:"var(--accent)"});
  const tag=svg(plot,"text",{class:"label"},"b");
  svg(plot,"text",{x:455,y:28},"f(t)");
  svg(plot,"text",{x:507,y:294},"t");
  const buttons=[...root.querySelectorAll<HTMLButtonElement>("[data-term]")];
  let focus:Focus="area";
  function highlight(role:Focus){
    focus=role;
    at("#meaning").textContent=explain[role];
    for(const button of buttons)button.setAttribute("aria-pressed",String(button.dataset["term"]===role));
    for(const node of formula.children){
      const id=node.getAttribute("data-instance")!,name=node.textContent;
      const on=role==="root"?id.startsWith("root.6."):role==="area"?name==="F"||name==="∫":name===role;
      node.setAttribute("fill",on?"var(--accent)":"currentColor");
    }
    curve.classList.toggle("lit",role==="root");
    region.setAttribute("fill-opacity",role==="area"?"1":".65");
  }
  highlight(focus);
  function update(p:number){
    const b=bound.valueAsNumber;
    const {width,other,average,base,limit,delta,showMean}=strip(b,p,side.checked?-1:1);
    const end=X(b), top=Y(limit);
    region.setAttribute("d",between(0,b));
    addition.setAttribute("d",width?between(b,other):"");
    for(const key of ["x1","x2"])edge.setAttribute(key,String(end));
    edge.setAttribute("y2",String(top));
    mark.setAttribute("cx",String(end));mark.setAttribute("cy",String(top));
    tag.setAttribute("x",String(end+(side.checked?13:-13)));tag.setAttribute("y",String(Math.min(top,average===null?top:Y(average))-17));
    rectangle.setAttribute("visibility",showMean?"visible":"hidden");
    if(showMean && average!==null)for(const [k,v] of Object.entries({
      x:Math.min(end,X(other)),width:Math.abs(end-X(other)),y:Y(average),height:Y(0)-Y(average)
    }))rectangle.setAttribute(k,String(v));
    at("output").textContent=number(b);
    at("#amount").textContent="F(b) = "+number(base,3);
    at("#here").textContent="Height = "+number(limit,3);
    plot.setAttribute("aria-label",`Area ${number(base,3)} at b = ${b}. Height ${number(limit,3)}. Change in area ${number(delta,4)}.`);
    at("#conclusion").hidden=p!==1;
    at("#ratio").hidden=p===1;
    const tiny=width!==0&&Math.abs(width)<.0005;
    at("#ratio").textContent=average===null?"F(b + h) − F(b)":p<.375?
      `h ≈ ${number(width,4)}    ΔF ≈ ${number(delta,4)}`:
      `ΔF / h ≈ ${number(average,4)}    ${tiny?"0 < |h| < 0.0005":"h ≈ "+number(width,4)}`;
    at("#why").textContent=p===1?
      "The height varies continuously. From either side the average approaches the height at b. The endpoint b now supplies the argument that was t inside the integral.":
      p<.125?"Move b directly, or press Play to explain the change at the current b.":
      p<.375?"The dark strip shows the change in area. On the left we remove area, so both the change and the width h are negative.":
      p<.625?"The outlined rectangle has the same area as the strip. Dividing by its width gives the average height.":
      "As the width tends to zero, compare the average with the point on the curve. At zero width the quotient itself is undefined.";
  }
  const player=timeline(at("#walk"),{id:"strip.explain",stops:areaStops,label:"Reason through the derivative",
    durationMs:areaDurations.reduce((a,b)=>a+b),intervalsMs:areaDurations,paint:update,
    reading:beat=>["Start from the shaded area.","Change the upper bound by h.","Read the average height.",
      "Let h approach zero.","Read the height at b."][Math.round(beat)]!});
  for(const button of buttons)button.onclick=()=>{
    player.pause();
    const role=button.dataset["term"];
    if(role==="area"||role==="b"||role==="t"||role==="root")highlight(role);
  };
  bound.oninput=side.onchange=()=>{player.pause(); update(player.position());};
  const controller=new AbortController();
  function move(event:PointerEvent){
    const matrix=plot.getScreenCTM();
    if(!matrix)return;
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    bound.value=String((point.x-38)/112);
    player.pause();highlight("b");update(player.position());
  }
  plot.addEventListener("pointerdown",e=>{
    if(!e.isPrimary||e.button!==0)return;
    plot.setPointerCapture(e.pointerId); move(e);
  },{signal:controller.signal});
  plot.addEventListener("pointermove",e=>{if(plot.hasPointerCapture(e.pointerId))move(e);},{signal:controller.signal});
  return {pause:player.pause,dispose(){
    controller.abort();player.dispose();bound.oninput=side.onchange=null;
    buttons.forEach(b=>{b.onclick=null;});
  }};
}
