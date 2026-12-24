import { button,svg } from "./dom.ts";
import { checkOrder,cyclePlan,derivative,questions,series } from "./cycle-model.ts";
import { timeline } from "./timeline.ts";
import "./cycle.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel cycle">
    <div class="controls" id="explore">
      <button class="advance">Differentiate once</button><span role="status"></span>
    </div>
    <div class="board-size" aria-hidden="true"></div>
    <div class="wheel"><svg aria-hidden="true"></svg><span class="center" aria-hidden="true">d/dx</span></div>
    <div class="scrub"></div>
    <div class="line controls"><button id="try">Try order 17</button>
      <p class="note">Each step differentiates once with respect to x, in radians. Order 0 is the original function.</p></div>
    <div class="quiz" hidden>
      <h3></h3><div class="options controls"></div>
      <p role="status"></p>
      <div class="controls"><button class="another">New order</button><button class="quit">Return to exploration</button></div>
    </div>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const wheel=at(".wheel"),drawing=root.querySelector("svg")!;
  const advance=root.querySelector<HTMLButtonElement>(".advance")!;
  let order=0,question=-1,answer:number|undefined;
  let geometry=cyclePlan(false);
  const slot=series.map(row=>{
    const node=document.createElement("span");
    node.className="place";
    node.setAttribute("aria-hidden","true");
    node.dataset["number"]="n = "+row.order;
    wheel.append(node);
    return node;
  });
  const tokens=series.map(row=>{
    const token=button(wheel,row.label,()=>{
      if(question!==-1)return;
      order=row.order;
      select();
    });
    token.dataset["derivative"]=row.id;
    token.setAttribute("aria-label","Order "+row.order+", "+row.label);
    return token;
  });
  const options=series.map(row=>button(at(".options"),row.label,()=>{
    answer=row.order;select();
  }));
  function select(){
    const prompt=questions[question];
    const current=derivative(prompt??order);
    const waiting=prompt!==undefined&&answer===undefined;
    advance.disabled=prompt!==undefined;
    at("#explore span").textContent=waiting?"Choose an answer below.":
      "Order "+current.order+"   ·   "+current.row.label+"   ·   "+current.turns+" full turn"+(current.turns===1?"":"s");
    tokens.forEach((b,i)=>{
      b.disabled=prompt!==undefined;
      b.setAttribute("aria-pressed",String(!waiting&&i===current.row.order));
    });
    at("#try").hidden=prompt!==undefined;
    at(".quiz").hidden=prompt===undefined;
    options.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===answer)));
    at(".quiz h3").textContent=prompt===undefined?"":"After "+prompt+" derivatives of sin x, which function remains?";
    const result=at(".quiz [role=status]");
    if(prompt===undefined||answer===undefined){result.textContent="";return;}
    const checked=checkOrder(prompt,answer);
    result.textContent=(checked.match?"Yes. ":"Check the remainder. ")+checked.why;
  }
  function ask(index:number){
    player.pause();
    question=index;
    answer=undefined;
    select();
    if(index===-1)advance.focus();else options[0]!.focus();
  }
  const pos=(node:HTMLElement,x:number,y:number)=>{
    node.style.left=(x/geometry.width*100)+"%";
    node.style.top=(y/geometry.height*100)+"%";
  };
  function prepare(narrow:boolean){
    geometry=cyclePlan(narrow);
    const {height,width,x,y,dx,dy}=geometry;
    wheel.classList.toggle("stacked",narrow);
    wheel.style.aspectRatio=width+"/"+height;
    drawing.setAttribute("viewBox",`0 0 ${width} ${height}`);
    drawing.replaceChildren();
    const marker=svg(svg(drawing,"defs"),"marker",{id:"clockwise",refX:9,refY:6,orient:"auto",
      markerWidth:12,markerHeight:12,markerUnits:"userSpaceOnUse"});
    svg(marker,"path",{fill:"var(--teal)",d:"M1 1 L11 6 L1 11 L4 6 Z"});
    // The arrowheads sit between the four destinations even while the
    // cards are back in the table.
    for(let i=0;i<4;i++){
      const arc=(t:number)=>[x+dx*Math.sin(t),y-dy*Math.cos(t)].join(" ");
      const a=i*Math.PI/2;
      svg(drawing,"path",{d:`M${arc(a)} A ${dx} ${dy} 0 0 1 ${arc(a+Math.PI/4)} A ${dx} ${dy} 0 0 1 ${arc(a+Math.PI/2)}`,
        "marker-mid":"url(#clockwise)",fill:"none",stroke:"var(--teal)","stroke-width":1.6});
    }
    pos(at(".center"),x,y);
    geometry.tracks.forEach((t,i)=>pos(slot[i]!,t.x,t.y));
  }
  // Only width selects the arrangement. Observing the wheel would also
  // pick up the height change we make when switching between layouts.
  const sensor=at(".board-size");
  let narrow=sensor.clientWidth<630;
  function paint(p:number){
    geometry.sample(p).forEach(({x,y},i)=>pos(tokens[i]!,x,y));
  }
  prepare(narrow);select();
  const player=timeline(at(".scrub"),{id:"cycle",label:"Fold the derivative table into a cycle",durationMs:7000,
    stops:["Table","Cycle","Return"],paint,
    reading:b=>b===0?"Choose a row, then differentiate.":b<1?"Keep each place open.":b===1?
      "One turn takes four steps.":"Return each function to its own row."});
  advance.onclick=()=>{order++;select();};
  at("#try").onclick=()=>ask(0);
  at(".another").onclick=()=>ask((question+1)%questions.length);
  at(".quit").onclick=()=>ask(-1);
  const observer=new ResizeObserver(()=>{
    if(narrow!==(sensor.clientWidth<630)){
      narrow=!narrow;prepare(narrow);paint(player.position());
    }
  });
  observer.observe(sensor);
  return {pause:player.pause,dispose(){observer.disconnect();player.dispose();root.replaceChildren();}};
}
