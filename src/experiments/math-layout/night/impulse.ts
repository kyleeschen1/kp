import { button,number } from "./dom.ts";
import { accumulate,collision,type Route } from "./net-force.ts";
import { forcePlot,momentumPlot } from "./impulse-charts.ts";
import { timeline } from "./timeline.ts";
import "./impulse.css";

const n=(v:number)=>number(v,3);
const vector=(x:number,y:number)=>"("+n(x)+", "+n(y)+")";
export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel impulse">
    <div class="controls set-up"><div id="axes" class="controls"></div><div id="method" class="controls"></div>
      <label><input type="checkbox"> Subdivide</label></div>
    <div class="pairing">
      <figure><figcaption class="eyebrow">Net force · N</figcaption><div class="plot"></div>
        <p class="note"><span class="x">Horizontal</span> <span class="y">Vertical</span></p>
      </figure>
      <figure><figcaption class="eyebrow" id="momentum-title"></figcaption><div class="arrow"></div>
        <p id="value"></p>
      </figure>
    </div>
    <div class="scrub"></div>
    <div class="line sum"><div></div><p></p><p class="note"></p></div>
    <div class="line"><h3 id="route"></h3><p class="note" id="require"></p></div>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const params=new URLSearchParams(location.search);
  const route:Route={vectors:params.get("vectors")==="1",calculus:params.get("calculus")==="1"};
  const split=root.querySelector<HTMLInputElement>("input")!;
  const axes=[false,true].map(v=>button(at("#axes"),v?"Both components":"Horizontal only",()=>{route.vectors=v;update();}));
  const methods=[false,true].map(v=>button(at("#method"),v?"Integrate":"Add areas",()=>{route.calculus=v;update();}));
  const force=forcePlot(at(".plot")),momentum=momentumPlot(at(".arrow"));
  function configure(){
    axes.forEach((b,i)=>b.setAttribute("aria-pressed",String(route.vectors===(i===1))));
    methods.forEach((b,i)=>b.setAttribute("aria-pressed",String(route.calculus===(i===1))));
    at(".impulse span.y").hidden=!route.vectors;
    at("#momentum-title").textContent=route.vectors?"Momentum change · N·s":"Horizontal change · Enlarged scale · N·s";
    const title=route.vectors?"Momentum change in the plane":"Horizontal component of momentum change";
    at("#route").textContent=title;
    const definition=at(".sum div");
    definition.replaceChildren();
    if(route.calculus){
      const sub=route.vectors?'<mi mathvariant="bold">F</mi>':'<msub><mi>F</mi><mi>x</mi></msub>';
      const delta=route.vectors?'<mi mathvariant="bold">p</mi>':'<msub><mi>p</mi><mi>x</mi></msub>';
      definition.innerHTML=`<math display="block"><mi>Δ</mi>${delta}<mo>=</mo><msubsup><mo>∫</mo><mn>0</mn><mi>t</mi></msubsup>
        ${sub}<mo>(</mo><mi>τ</mi><mo>)</mo><mi>d</mi><mi>τ</mi></math>`;
    }else definition.textContent=route.vectors?"Add the two changes in momentum.":"Add the signed areas under the horizontal force.";
    const note=route.vectors?"Add the two directions independently.":"The horizontal reading alone cannot tell us the vertical change.";
    at("#require").textContent=note+" "+(route.calculus?
      "In the integral, τ is the time variable and t is the stopping time.":
      "Rectangle areas are exact here because the force is constant in each interval.");
  }
  configure();
  function paint(p:number){
    const state=accumulate(p*3,route,split.checked);
    force(state);momentum(state);
    const answer=state.kind==="vector"?vector(state.x,state.y):n(state.x);
    at("#value").textContent=(route.vectors?"Δp":"Δpₓ")+" = "+answer+" N·s";
    const parts=state.kind==="vector"?state.terms.map(t=>vector(t.x,t.y)):
      state.terms.map((t,i)=>collision[i]!.x+" × "+n(t.duration));
    at(".sum p").textContent=parts.join(" + ")+" = "+answer+" N·s";
    const count=state.pieces.filter(t=>t.duration>1e-10).length;
    at(".sum .note").textContent=split.checked?"The same area through "+n(state.time)+" s, split into "+count+
      (count===1?" piece.":" pieces.")+" Each full piece spans ¼ s.":
      "The first interval lasts one second. The next lasts two.";
  }
  const player=timeline(at(".scrub"),{id:"impulse",durationMs:5800,stops:["0 s","1 s","2 s","3 s"],initial:2/3,paint,
    label:"Elapsed time",reading:t=>t===0?"Start at rest.":t<=1?"Accumulate horizontal impulse.":
      "Horizontal momentum stays fixed."});
  function update(){player.pause();configure();paint(player.position());}
  split.onchange=update;
  return {pause:player.pause,dispose(){split.onchange=null;player.dispose();root.replaceChildren();}};
}
