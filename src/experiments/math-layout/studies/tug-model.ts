import {compileKpCrossViewAttentionPlan} from "../../../tutorial/cross-view-attention.ts";
import {validateKpCrossViewCorrespondenceMap} from "../../../tutorial/cross-view-correspondence.ts";
import {projectKpReaderAttention} from "../../../reader/runtime/attention-projector.ts";
import type {KpLessonAttentionPlan} from "../../../reader/document/public-api.ts";
import {LayoutGap} from "../layout-values.ts";
import {fixedRow,initialSum,row,uses} from "../night/indexed-sum.ts";

export const sum=initialSum();
export type Index="i"|"j";
export type Treatment="nudge"|"pull"|"still";

function links(index:Index){
  const fixed=index==="i";
  const meaning=fixed?"Row 2 stays fixed. Look at the first digit of each matrix subscript.":
    "Count from 1 to 3. The last digit under a must agree with the digit under x.";
  const source=fixed?[fixedRow.output,fixedRow.matrix]:[sum.scope.binderDeclarationId,...sum.scope.boundReferenceIds];
  const instances=fixed?[fixedRow.result,...sum.terms.map(t=>fixedRow.at(t.index))]:
    sum.terms.flatMap(t=>t.refs.filter(r=>r.owner===uses.counter).map(r=>r.id));
  const prose="reading."+index;
  const from=source[0]!;
  const members=[...source,...instances,prose].map(id=>({
    id,selectorId:id,role:fixed?"free row":"bound index",
    viewId:id===prose?"reading":instances.includes(id)?"expansion":"sum"
  }));
  // Numerals instantiate a binding. They are related to the symbolic name,
  // but the three values of j are not one semantic identity.
  const map={id:"index."+index,members,
    identities:[{id:fixed?row:uses.counter,meaning,memberIds:source}],
    correspondences:members.slice(1).map(({id})=>({
      id:"follow."+id,sourceMemberId:from,targetMemberId:id,reversible:true,
      kind:"representation-to-representation" as const,summary:meaning
    }))};
  const invalid=validateKpCrossViewCorrespondenceMap(map)[0];
  if(invalid)throw new LayoutGap(invalid.path,invalid.message);
  const plan=compileKpCrossViewAttentionPlan({map,id:map.id,correspondenceIds:map.correspondences.map(c=>c.id)});
  const refs=new Set(plan.salience.intents.flatMap(intent=>intent.kind==="transmit"?
    [...intent.sourceEntityIds,...intent.targetEntityIds]:[]));
  const times=[0,100,800,900,1000];
  const attention:KpLessonAttentionPlan={kind:"phased-attention-v1",
    phases:(["orient","act","settle","inspect"] as const).map((kind,k)=>({
      id:map.id+"."+kind,kind,beatId:map.id,checkpointId:prose,startProgressPermille:times[k]!,
      endProgressPermille:times[k+1]!,cue:meaning,focusRefs:[...refs]
    }))};
  return {map,prose,meaning,attention,refs};
}
export const indices={i:links("i"),j:links("j")};
export function tugPose(index:Index,p:number,mode:Treatment,pull:number,reduced=false){
  if(!Number.isFinite(pull))throw new LayoutGap("tug","Use a finite displacement.");
  const stage=projectKpReaderAttention({attention:indices[index].attention,progressPermille:1000*p})!;
  const still=reduced||mode==="still";
  const nudge=mode==="nudge"&&stage.motionGate==="play"?-.085*Math.sin(Math.PI*stage.phaseProgress)**2:0;
  // The counter has 0.168em of headroom below the sum. Limit the combined
  // displacement so that pulling a paused nudge cannot touch the operator.
  const displacement=still?0:Math.max(-.12,Math.min(.12,nudge+pull));
  return {stage,still,displacement};
}
