import type { Notation as N } from "../cases.ts";
import { LayoutGap, opticalLayout, type Mark } from "../layout.ts";
import { sampleKpLessonCanonicalDistributionMotion } from "../../../animation/distribution-motion-profile.ts";

export const part = (id:string, notation:N):N => ({part:id,notation});
export const row = (...items:N[]):N => ({row:items});
export const fraction = (id:string, numerator:N, denominator:N):N => part(id,{numerator,denominator});

type Links = Readonly<Record<string,string>>;
export type Change = {
  // One entry per changing part. Birth and collection have their own
  // anchors, so identical characters never select destinations by value.
  split?: Links; collect?: Links; copy?: Links;
  openAround?: string; lowerAfterReflow?: string;
};
export type ProofStep = {
  name:string; notation:N; reading:string; explain:string;
};
export type Proof = {
  id:string; steps:readonly ProofStep[];
  moves:readonly (Change & { ms:number })[]; attention:readonly string[];
};
type Material = { key:string; part:string; mark:Mark };
type Station = ReturnType<typeof station>;

function station(n:N) {
  const box=opticalLayout(n,"display","standard");
  const marks=new Map<string,Material>();
  const groups=new Map<string,Material[]>();
  for(const m of box.marks){
    const key=m.occurrence, name=key?.split("::")[0];
    if(!key||!name||marks.has(key))throw new LayoutGap(key??m.id,"Give each occurrence exactly one local name.");
    const item={key,part:name,mark:{...m,x:m.x-box.width/2}};
    marks.set(key,item);
    const members=groups.get(name)??[];
    members.push(item);
    groups.set(name,members);
  }
  if(!marks.size)throw new LayoutGap("proof","Provide a visible expression.");
  return {box,marks,groups};
}
const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
const smooth=(v:number)=>v<=0?0:v>=1?1:v*v*(3-2*v);
const width=(m:Mark)=>m.kind==="rule"?m.width:1;

function anchor(s:Station, name:string|undefined, id:string) {
  const group=name && s.groups.get(name);
  if(!group||!group.length)throw new LayoutGap(id,"Declare an existing origin or collection target for "+id+".");
  const xs=group.map(({mark})=>mark.x+(mark.kind==="rule"?mark.width/2:.24)*mark.size);
  return {x:(Math.min(...xs)+Math.max(...xs))/2,y:group[0]!.mark.y};
}

function transition(a:Station,b:Station,change:Change) {
  const source=a.marks, target=b.marks;
  const hinge=change.openAround ? anchor(b,change.openAround,"opening") : undefined;
  const drop=change.lowerAfterReflow;
  if (hinge&&!change.copy || drop&&(!a.groups.has(drop)||!b.groups.has(drop)))
    throw new LayoutGap("opening","Choose an existing pivot for the copy or a retained sign to lower.");
  for(const [from,to,links] of [[a,b,change.collect],[b,a,change.split],[b,a,change.copy]] as const)
    for(const [id,other] of Object.entries(links??{})) {
      if(!from.groups.has(id)||to.groups.has(id)||!to.groups.has(other))
        throw new LayoutGap(id,"Check the changing role and the other endpoint of its link.");
    }
  return [...new Set([...source.keys(),...target.keys()])].map(key=>{
    const pre=source.get(key),post=target.get(key);
    const {mark,part}=(pre??post)!;
    const copy=change.copy?.[part];
    const original=copy ? source.get(copy+key.slice(part.length)) : undefined;
    if(copy && (!original || change.split?.[part]))
      throw new LayoutGap(part,"A copied role needs an exact source with no second origin.");
    const from=pre?.mark??original?.mark;
    const to=post?.mark;
    if(from&&to){
      if(from.kind!==to.kind || (from.kind==="glyph"&&to.kind==="glyph"&&
          (from.char!==to.char||from.face!==to.face)))
        throw new LayoutGap(part,"Changing ink needs separate names for the two roles.");
      // A split fraction has a new numerator already in transit. Unfold
      // its copied frame beneath it, instead of sweeping two integral
      // signs and a differential through the first integrand.
      if (hinge && copy) return {key,part,mark,pose(p:number){
        const t=sampleKpLessonCanonicalDistributionMotion(p).followerProgress;
        return {x:mix(hinge.x,to.x,t),y:mix(hinge.y,to.y,t),
          sx:t*to.size*width(to),sy:t*to.size,opacity:t>0?1:0};
      }};
      return {key,part,mark,pose(p:number){
        const motion=copy?sampleKpLessonCanonicalDistributionMotion(p):null;
        const leader=original && target.get(original.key)?.mark;
        const t=motion?.followerProgress??smooth(drop?p/.73:p);
        const x=leader ? mix(from.x,leader.x,smooth(p)) : from.x;
        const y=leader ? mix(from.y,leader.y,smooth(p)) : from.y;
        return {x:mix(x,to.x,t),y:mix(y,to.y,part===drop ? smooth((p-.62)/.36) : t),
          sx:mix(from.size*width(from),to.size*width(to),t),
          sy:mix(from.size,to.size,t),opacity:motion?.followerOpacity??1};
      }};
    }
    const growing=!!to;
    const pivot=growing ? anchor(a,change.split?.[part],part) : anchor(b,change.collect?.[part],part);
    return {key,part,mark,pose(p:number){
      // Ink that changes name is collected before the replacement opens.
      // Both directions evaluate this same path, including interruption.
      const t=smooth(growing ? (p-.32)/.47 : (.56-p)/.41);
      return {x:mix(pivot.x,mark.x,t),y:mix(pivot.y,mark.y,t),sx:t*mark.size*width(mark),sy:t*mark.size,opacity:t>0?1:0};
    }};
  });
}

export function compileProof(proof:Proof){
  const n=proof.moves.length;
  if(!n||proof.steps.length!==n+1||proof.moves.some(m=>!(m.ms>0&&Number.isFinite(m.ms))))
    throw new LayoutGap(proof.id,"Provide a positive interval for each adjacent pair of steps.");
  const states=proof.steps.map(step=>station(step.notation));
  const tracks=proof.moves.map((change,i)=>transition(states[i]!,states[i+1]!,change));
  const material=new Map<string,Material>();
  for(const state of states)for(const [k,v] of state.marks){
    const prior=material.get(k)?.mark;
    if(prior && (prior.kind!==v.mark.kind || (prior.kind==="glyph"&&v.mark.kind==="glyph"&&
      (prior.char!==v.mark.char||prior.face!==v.mark.face))))
      throw new LayoutGap(k,"A reused address must still carry its original ink.");
    material.set(k,v);
  }
  const width=Math.max(...states.map(s=>s.box.width))+.7;
  const rise=Math.max(...states.map(s=>s.box.rise))+.24;
  const depth=Math.max(...states.map(s=>s.box.depth))+.24;
  function sample(p:number){
    if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("time","Choose a time in [0,1].");
    const i=Math.min(n-1,Math.floor(p*n));
    return tracks[i]!.map(track=>({key:track.key,part:track.part,...track.pose(p*n-i)}));
  }
  return {material,states,width,rise,depth,sample};
}
