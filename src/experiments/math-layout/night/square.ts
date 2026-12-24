import "katex/dist/katex.css";
import { draw } from "../ink.ts";
import { layout } from "../layout.ts";
import { button,number,svg } from "./dom.ts";
import { arrows,diagram,expression,nodes,radius,routes } from "./square-model.ts";
import { timeline } from "./timeline.ts";
import "./square.css";

function drawing(host:HTMLElement){
  const art=svg(host,"svg",{viewBox:"0 0 480 404",role:"img",class:"square-graph"});
  const defs=svg(art,"defs");
  const frame=svg(svg(defs,"clipPath",{id:"rule-window"}),"rect",{x:-4,y:-22,height:46});
  for(const [name,color] of [["via-b","var(--teal)"],["via-c","var(--accent)"]] as const) {
    const marker=svg(defs,"marker",{id:name,markerUnits:"userSpaceOnUse",markerWidth:13,markerHeight:12,
      refX:12,refY:6,orient:"auto"});
    svg(marker,"path",{d:"M0,1 L12,6 L0,11 L3,6 Z",fill:color});
  }
  const labels=arrows.map(({key,from,to})=>{
    const path=from==="B"||to==="B"?"via-b":"via-c";
    const line=svg(art,"line",{"data-arrow":key,"marker-end":"url(#"+path+")",class:path});
    const label=svg(art,"g",{"data-rule":key,class:path});
    const brief=layout(key,"display",key);
    const rule=key==="f"?layout("f(t)="+expression(routes(2,0).maps.f),"display",key):brief;
    const formula=draw(rule);
    const em=26;
    // These marks use 1000 units per em. Nested SVG viewports may
    // resolve CSS dimensions against the entire diagram in Chromium.
    const marks=svg(label,"g",{fill:"currentColor",transform:"translate(0 7) scale("+em/1000+")"});
    marks.append(...formula.children);
    if(key==="f")label.setAttribute("clip-path","url(#rule-window)");
    return {line,label,width:(f:number)=>em*(brief.width+(rule.width-brief.width)*f)};
  });
  const dots=nodes.map(name=>{
    const node=svg(art,"g",{"data-node":name});
    svg(node,"circle",{r:radius});
    svg(node,"text",{y:8,"text-anchor":"middle"},name);
    return {node,name};
  });
  return (p:number)=>{
    const {at,edges,open}=diagram(p);
    for(const {name,node} of dots){
      const point=at(name);
      node.setAttribute("transform",`translate(${point.x} ${point.y})`);
    }
    edges.forEach(({key,source,target,label},i)=>{
      const shape=labels[i]!;
      shape.line.setAttribute("x1",String(source.x));shape.line.setAttribute("y1",String(source.y));
      shape.line.setAttribute("x2",String(target.x));shape.line.setAttribute("y2",String(target.y));
      const w=shape.width(open);
      if(key==="f")frame.setAttribute("width",String(4+w));
      shape.label.setAttribute("transform",`translate(${label.x-w/2} ${label.y})`);
    });
    const description="Four copies of the real line. A to B by f"+(open===1?", f of t equals twice t":"")+
      ", then to D by h. A to C by g, then to D by k.";
    if(art.getAttribute("aria-label")!==description)art.setAttribute("aria-label",description);
  };
}

export function mount(root:HTMLElement) {
  root.innerHTML=`<div class="pairing square">
    <figure class="panel"><figcaption class="eyebrow">A, B, C and D each represent the real line</figcaption>
      <div class="drawing"></div><div class="scrub"></div>
    </figure>
    <section class="panel"><div class="controls" id="maps"><span>Last map</span></div>
      <div class="line via-b"><h3>A → B → D</h3><p class="rules"></p><p class="composition"></p></div>
      <div class="line via-c"><h3>A → C → D</h3><p class="rules"></p><p class="composition"></p></div>
      <div class="controls line" id="inputs"><span>Test t</span></div>
      <div id="verdict" role="status"><p id="through"></p><h3></h3><p class="note"></p></div>
    </section></div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let m:2|3=2,t=-1;
  const player=timeline(at(".scrub"),{id:"square",durationMs:4500,stops:["Square","Diamond","Define f"],
    label:"Rearrange the diagram",reading:b=>b===0?"Follow two paths from A to D.":b<=1?
      "The four maps stay the same.":"Read the definition of f beside its arrow.",paint:drawing(at(".drawing"))});
  const choices=([2,3] as const).map(v=>button(at("#maps"),"k(t) = "+v+"t",()=>{m=v;update();}));
  const samples=[-1,0,2].map(v=>button(at("#inputs"),number(v),()=>{t=v;update();}));
  function update(){
    const {upper,lower,maps,equal,coincide}=routes(m,t);
    choices.forEach((b,i)=>b.setAttribute("aria-pressed",String(m===i+2)));
    samples.forEach(b=>b.setAttribute("aria-pressed",String(b.textContent===number(t))));
    for(const [path,a,b,route] of [[".via-b","f","h",upper],[".via-c","g","k",lower]] as const){
      at(path+" .rules").textContent=a+"(t) = "+expression(maps[a])+"     "+b+"(t) = "+expression(maps[b]);
      at(path+" .composition").textContent=b+"("+a+"(t)) = "+expression(route.rule).replace("+"," + ");
    }
    const through=(r:typeof upper)=>[t,r.step,r.end].map(v=>number(v)).join(" → ");
    at("#through").replaceChildren(...[upper,lower].map((route,i)=>{
      const run=document.createElement("span");
      run.textContent=(i?"Via C   ":"Via B   ")+through(route);
      return run;
    }));
    at("#verdict h3").textContent=equal?"Both paths agree for every t.":coincide?
      "Same value here, different functions.":"Different outputs at t = "+number(t)+".";
    at("#verdict .note").textContent=equal?"Both expressions have the same slope and intercept. The diagram commutes.":
      "The slopes differ, so the diagram does not commute. "+(coincide?
        "At −1, both paths happen to end at zero. Try 0.":"They meet only at t = −1.");
  }
  update();
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
