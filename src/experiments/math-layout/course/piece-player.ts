import { svg } from "../night/dom.ts";
import { face } from "../face/math-face.ts";
import { paintMark } from "../face/paint.ts";
import { notationView } from "./notation-view.ts";
import { readProof,type ProofOptions } from "./proof-controls.ts";
import { pieceTracks } from "./piece-tracks.ts";
import type { Proof } from "./proof-tracks.ts";

export function piecePlayer(host:HTMLElement,proof:Proof,options:ProofOptions={}){
  const plan=pieceTracks(proof);
  return readProof(host,proof,ink=>{
    const {width,rise,depth}=plan;
    const surface=svg(ink,"svg",{viewBox:`${-width/2} ${-rise} ${width} ${rise+depth}`,"aria-hidden":"true"});
    surface.style.width=width+"em";
    const paths=new Map([...plan.material].map(([key,{part,mark}])=>{
      const path=paintMark(surface,mark.kind==="glyph"?mark:{...mark,width:1});
      path.setAttribute("data-address",key);
      path.setAttribute("data-part",part);
      if(proof.attention.includes(part))path.setAttribute("color","var(--accent)");
      const k=mark.kind==="glyph"?1/face.units:1;
      return [key,{path,k,ky:mark.kind==="glyph"?-k:k}];
    }));
    return p=>{
      const poses=plan.sample(p);
      const active=new Set(poses.filter(m=>m.opacity>0).map(m=>m.key));
      for(const [key,{path}] of paths){
        path.setAttribute("visibility",active.has(key)?"visible":"hidden");
        if(!active.has(key)){path.removeAttribute("transform");path.removeAttribute("opacity");}
      }
      for(const m of poses){
        if(!m.opacity)continue;
        const {path,k,ky}=paths.get(m.key)!;
        path.setAttribute("transform",`translate(${m.x} ${m.y}) scale(${k*m.sx} ${ky*m.sy})`);
        path.setAttribute("opacity",String(m.opacity));
      }
    };
  },(eq,i)=>{
    eq.removeAttribute("role");eq.removeAttribute("aria-label");
    notationView(eq,proof.steps[i]!.notation);
  },options);
}
