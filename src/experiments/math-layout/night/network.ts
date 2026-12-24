import "katex/dist/katex.css";
import {draw} from "../ink.ts";
import {layout,type Box} from "../layout.ts";
import {button,svg} from "./dom.ts";
import {label,links,names,network,origin,source} from "./network-model.ts";
import {timeline} from "./timeline.ts";
import "./network.css";

function formula(parent:SVGElement,box:Box,x:number,y:number,em:number){
  const marks=svg(parent,"g",{fill:"currentColor",transform:`translate(${x-em*box.width/2} ${y}) scale(${em/1000})`});
  const glyphs=draw(box);
  [...glyphs.children].forEach((node,i)=>{
    const m=box.marks[i]!;
    if(m.occurrence)node.setAttribute("data-occurrence",m.occurrence);
    if(box===label)node.setAttribute("data-projects",source.marks[i]!.id);
  });
  marks.append(...glyphs.children);
}

function drawNetwork(host:HTMLElement){
  const art=svg(host,"svg",{viewBox:"0 0 550 489",role:"img"});
  const defs=svg(art,"defs");
  for(const kind of ["usual","closing","detour"]){
    const head=svg(defs,"marker",{id:"head-"+kind,markerWidth:5,markerHeight:5,refX:5,
      refY:2.5,orient:"auto",markerUnits:"strokeWidth"});
    svg(head,"path",{d:"M0,0 L5,2.5 L0,5 L1,2.5 Z",class:kind});
  }
  const shafts=links.map(([a,b])=>{
    const kind=b==="G"||a==="G"?"detour":a==="C"&&b==="F"?"closing":"usual";
    return svg(art,"line",{class:kind,"data-edge":a+b,"marker-end":"url(#head-"+kind+")"});
  });
  const card=svg(art,"g",{"data-rule":"rule.expression"});
  svg(card,"rect",{x:20,y:396,width:172,height:78,rx:12,fill:"var(--warm)"});
  formula(card,layout("g(t)=","text","rule.signature"),81,origin.y+9,32);
  formula(card,source,origin.x,origin.y+9,32);
  const circles=names.map(key=>{
    const node=svg(art,"g",{"data-stop":key});
    const ring=svg(node,"circle",{});
    if(key==="G")formula(node,label,0,9,32);
    else svg(node,"text",{y:10,"text-anchor":"middle","font-size":31,fill:"currentColor"},key);
    return {node,ring,key};
  });
  return (state:ReturnType<typeof network>,summary:string)=>{
    art.setAttribute("aria-label","A to B to C to D to A. B leads to E. "+summary);
    state.edges.forEach(({geometry:g,weight},i)=>{
      const line=shafts[i]!;
      if(g?.kind!=="arrow"){
        line.setAttribute("display","none");
        for(const key of ["x1","y1","x2","y2","stroke-width"])line.removeAttribute(key);
        return;
      }
      line.removeAttribute("display");
      for(const [k,v] of Object.entries({x1:g.tail.x,y1:g.tail.y,x2:g.tip.x,y2:g.tip.y,"stroke-width":2.9*weight}))
        line.setAttribute(k,String(v));
    });
    for(const {node,ring,key} of circles){
      const {x,y,r}=state.at(key);
      if(key==="G"&&!state.flight){
        node.setAttribute("display","none");
        node.removeAttribute("transform");
        ring.removeAttribute("r");
        continue;
      }
      node.removeAttribute("display");
      node.setAttribute("transform",`translate(${x} ${y})`);
      ring.setAttribute("r",String(key==="G"?r*Math.max(0,3*state.flight-2):r));
    }
  };
}
export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel network"><div class="pairing">
    <figure></figure>
    <div class="routes">
      <p class="eyebrow">Routes without a loop</p>
      <h2 id="links"></h2><p id="meaning"></p>
      <div class="line"><h3>Where did t² come from?</h3>
      <p id="copy"></p><p class="note">The arrows show which card can come next. They don’t apply the function.</p></div>
      <div class="line"><h3>Can the arrow still fit?</h3><div class="controls"></div>
        <p class="note" role="status"></p></div>
    </div></div><div id="scrub"></div></section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let tight=false;
  const draw=drawNetwork(at("figure"));
  const crowd=button(at(".routes .controls"),"Bring E close to B",()=>{
    tight=!tight;
    player.pause();
    paint(player.position());
  });
  let last="";
  function paint(p:number){
    const state=network(p,tight);
    const direct=state.redirect<1,detour=state.join>0;
    const walk=(direct?"C → F":"")+(direct&&detour?"   or   ":"")+(detour?"C → t² → F":"");
    draw(state,walk+(tight?" Arrow from B to E hidden for lack of space.":""));
    const reading=walk+(state.flight===0?"ready":state.flight<1?"in flight":"landed")+tight;
    if(last===reading)return;
    last=reading;
    at("#links").textContent=walk;
    at("#meaning").textContent=direct?detour?"Both routes to F are open.":"One move takes you from C to F.":
      "It now takes two moves to get to F. You can still follow the cycle back to C.";
    at("#copy").textContent=state.flight===0?"The rule below the cycle supplies the label for a new stop.":
      state.flight<1?"A copy is moving. The original stays in the rule.":
      "The t and its exponent each point back to their own mark in g(t). The two labels can move independently.";
    const problem=state.edges.find(e=>e.geometry?.kind==="gap");
    crowd.setAttribute("aria-pressed",String(tight));
    crowd.textContent=tight?"Restore the spacing":"Bring E close to B";
    at("[role=status]").textContent=problem?"Only four units separate the circles. B still leads to E, but there’s too little room to draw its arrow.":
      "Each arrow runs from one circle’s boundary to the next.";
  }
  const player=timeline(at("#scrub"),{id:"network",durationMs:7600,
    label:"Follow the graph through a change of route",
    stops:["Rows","Ring","Copy","Join","Reroute"],paint,reading:b=>b<=1?"The six stops keep their connections.":
      b<=2?"Copy the label from the rule.":b<=3?"Join the extra stop to C and F.":"Close the direct route."});
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
