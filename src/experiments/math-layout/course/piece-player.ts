import { retainedInk } from "./piece-ink.ts";
import { notationView } from "./notation-view.ts";
import { readProof,type ProofOptions } from "./proof-controls.ts";
import { pieceTracks } from "./piece-tracks.ts";
import type { Proof } from "./proof-tracks.ts";

export function piecePlayer(host:HTMLElement,proof:Proof,options:ProofOptions={}){
  const plan=pieceTracks(proof);
  return readProof(host,proof,ink=>retainedInk(ink,plan,proof.attention),(eq,i)=>{
    eq.removeAttribute("role");eq.removeAttribute("aria-label");
    notationView(eq,proof.steps[i]!.notation);
  },options);
}
