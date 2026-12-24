import { LayoutGap } from "../layout-values.ts";
import type { Piece } from "../face/box.ts";
import { typeset } from "../face/typeset.ts";
import { proofTracks,type Proof } from "./proof-tracks.ts";

// A different optical glyph or a joined assembly needs an explicit handoff.
// Ordinary SVG translations cannot stand in for that correspondence.
export function pieceTracks(proof:Proof){
  return proofTracks<Piece>(proof,n=>{
    const box=typeset(n);
    for(const m of box.marks){
      if(!m.roles.length)throw new LayoutGap(m.id,"Name every moving role.");
      if(m.assembly)throw new LayoutGap(m.id,"Choose a movement for the entire joined outline.");
    }
    return box;
  },(a,b)=>a.kind==="glyph"?b.kind==="glyph"&&a.glyph.id===b.glyph.id:
    b.kind==="rule"&&a.symbol===b.symbol&&a.height===b.height,m=>m.size*(m.kind==="glyph"?m.glyph.rise+m.glyph.depth:m.height));
}
