import { LayoutGap } from "../layout-values.ts";
import type { Piece } from "../face/box.ts";
import { typeset } from "../face/typeset.ts";
import { proofTracks,type Proof } from "./proof-tracks.ts";
import { prepareRelease } from "./release.ts";

// A different optical glyph or a joined assembly needs an explicit handoff.
// Ordinary SVG translations cannot stand in for that correspondence.
export function pieceTracks(proof:Proof){
  const plan=proofTracks<Piece>(proof,n=>{
    const box=typeset(n);
    for(const m of box.marks){
      if(!m.roles.length)throw new LayoutGap(m.id,"Name every moving role.");
      if(m.assembly)throw new LayoutGap(m.id,"Choose a movement for the entire joined outline.");
    }
    return box;
  },(a,b)=>a.kind==="glyph"?b.kind==="glyph"&&a.glyph.id===b.glyph.id:
    b.kind==="rule"&&a.symbol===b.symbol&&a.height===b.height,m=>m.size*(m.kind==="glyph"?m.glyph.rise+m.glyph.depth:m.height));
  if(!proof.moves.some(m=>m.release))return plan;
  const marks=(i:number)=>[...plan.states[i]!.marks.values()].map(m=>m.mark);
  const transfers=proof.moves.map((change,i)=>{
    if(!change.release)return undefined;
    if(Object.keys(change).some(k=>k!=="ms"&&k!=="release"))
      throw new LayoutGap(proof.id,"Keep a numerator release separate from changing the algebra.");
    return prepareRelease(marks(i),marks(i+1),change.release);
  });
  return {...plan,sample(p:number){
    const i=Math.min(transfers.length-1,Math.floor(p*transfers.length));
    const transfer=transfers[i];
    return transfer?transfer.sample(p*transfers.length-i).marks:plan.sample(p);
  }};
}
