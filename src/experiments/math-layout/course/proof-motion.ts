import { opticalLayout,type Mark } from "../layout.ts";
import { proofTracks,type Proof } from "./proof-tracks.ts";
export { row,part,fraction,type Change,type Proof,type ProofStep } from "./proof-tracks.ts";

export function compileProof(proof:Proof) {
  return proofTracks<Mark>(proof,n=>opticalLayout(n,"display","standard"),(a,b)=>
    a.kind==="rule"?b.kind==="rule":b.kind==="glyph"&&a.face===b.face&&a.char===b.char);
}
