import {camera,depth,terms,type Term} from "../night/depth-product.ts";
import {svg,number} from "../night/dom.ts";
import type {readMatrix} from "./matrix-model.ts";

export function stack(host:HTMLElement,pick:(t:Term)=>void){
  const {width,height}=depth;
  const art=svg(host,"svg",{viewBox:`0 0 ${width} ${height}`,role:"group","aria-label":"Three outer products. Choose a term."});
  const planes=[0,1,2].map(k=>{
    const plane=svg(art,"polygon",{"data-plane":k});
    return {plane,corners:[[0,0],[0,2],[1,2],[1,0]].map(([i,j])=>terms.find(t=>t.i===i&&t.j===j&&t.k===k)!)};
  });
  const wire=svg(art,"polyline",{fill:"none",stroke:"var(--accent)","stroke-dasharray":"4 4","stroke-width":1.6});
  const members=terms.map(term=>{
    const node=svg(art,"g",{"data-product":term.id,role:"button",tabindex:0});
    svg(node,"circle",{r:19});
    const label=svg(node,"text",{"text-anchor":"middle",y:6});
    node.onclick=()=>pick(term);
    node.onkeydown=e=>{if(e.key===" "||e.key==="Enter"){e.preventDefault();pick(term);}};
    return {node,label};
  });
  return (model:ReturnType<typeof readMatrix>,p:number)=>{
    const {project}=camera(p);
    const point=(t:Term)=>{const q=project(t);return q.x+","+q.y;};
    planes.forEach(({plane,corners},k)=>{
      plane.setAttribute("points",corners.map(point).join(" "));
      plane.classList.toggle("layer",model.pair.index===k);
    });
    wire.setAttribute("points",model.layers.filter(q=>q.inDot).map(q=>point(q.term)).join(" "));
    members.forEach(({node,label},i)=>{
      const {term,amount,inDot,inLayer,exact}=model.layers[i]!;
      const {x,y,scale}=project(term);
      node.setAttribute("transform",`translate(${x} ${y}) scale(${scale})`);
      node.setAttribute("aria-pressed",String(exact));
      node.classList.toggle("on-wire",inDot);
      node.classList.toggle("on-plane",inLayer);
      node.setAttribute("aria-label",`Row ${term.i+1}, column ${term.j+1}, term ${term.k+1} gives ${number(amount)}`);
      label.textContent=number(amount);
    });
  };
}
