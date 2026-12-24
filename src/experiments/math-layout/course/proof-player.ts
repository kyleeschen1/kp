import "katex/dist/katex.css";
import { draw } from "../slot-player.ts";
import { compileProof, type Proof } from "./proof-motion.ts";
import { readProof } from "./proof-controls.ts";

export function proofPlayer(host:HTMLElement,proof:Proof) {
  const plan=compileProof(proof);
  const {width,rise,depth}=plan;
  return readProof(host,proof,ink=>{
    const items=[...plan.material.values()];
    const picture=draw({width,rise,depth,marks:items.map(({key,mark})=>({...mark,id:key,
      ...(mark.kind==="rule"?{width:1}:{})}))});
    picture.style.removeProperty("vertical-align");
    picture.style.removeProperty("height");
    picture.style.maxWidth="100%";
    const layer=new Map(items.map(({key,part},i)=>{
      const node=picture.children[i]!;
      node.setAttribute("data-part",part);
      if(proof.attention.includes(part))node.setAttribute("fill","var(--accent)");
      return [key,node];
    }));
    ink.append(picture);
    return p=>{
      const poses=plan.sample(p);
      const active=new Set(poses.filter(p=>p.opacity>0).map(m=>m.key));
      for(const [key,node] of layer)node.setAttribute("visibility",active.has(key)?"visible":"hidden");
      for(const pose of poses){
        const node=layer.get(pose.key)!;
        node.setAttribute("transform",`translate(${1000*(pose.x+width/2)} ${1000*pose.y}) scale(${pose.sx} ${pose.sy})`);
        node.setAttribute("opacity",String(pose.opacity));
      }
    };
  },(eq,i)=>eq.append(draw(plan.states[i]!.box)));
}
