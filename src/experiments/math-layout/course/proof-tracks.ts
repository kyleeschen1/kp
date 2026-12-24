import type { Notation as N } from "../cases.ts";
import { branch,type FactorBranch } from "../slot-sample.ts";
import { LayoutGap } from "../layout-values.ts";
import type {Release} from "./release.ts";
import { sampleKpLessonCanonicalDistributionMotion } from "../../../animation/distribution-motion-profile.ts";

export const part = (id:string, notation:N):N => ({part:id,notation});
export const row = (...items:N[]):N => ({row:items});
export const fraction = (id:string, numerator:N, denominator:N):N => part(id,{numerator,denominator});

type Links = Readonly<Record<string,string>>;
export type Change = {
  // One entry per changing part. Birth and collection have their own
  // anchors, so identical characters never select destinations by value.
  split?: Links; collect?: Links; copy?: Links;
  // Describe links in the direction of a split. Reversal then samples
  // the very same copy profile for a many-to-one collection.
  backward?:boolean;
  distribution?:{grouping:readonly string[]};
  openAround?: string; lowerAfterReflow?: string;
  release?:Release;
  readable?:{kind:"receive-copy"|"replace-frame";during:string};
};
export type ProofStep = {
  name:string; notation:N; reading:string; explain:string;
};
export type Proof = {
  id:string; steps:readonly ProofStep[];
  moves:readonly (Change & { ms:number })[]; attention:readonly string[];
};
type Mark = {id:string;x:number;y:number;size:number;occurrence?:string} &
  ({kind:"glyph"}|{kind:"rule";width:number});
type Sheet<M>={width:number;rise:number;depth:number;marks:M[]};
type Material<M> = { key:string; part:string; mark:M };
type Station<M extends Mark>=ReturnType<typeof station<M>>;

function station<M extends Mark>(box:Sheet<M>){
  const marks=new Map<string,Material<M>>();
  const groups=new Map<string,Material<M>[]>();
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

function anchor<M extends Mark>(s:Station<M>, name:string|undefined, id:string) {
  const group=name && s.groups.get(name);
  if(!group||!group.length)throw new LayoutGap(id,"Declare an existing origin or collection target for "+id+".");
  const xs=group.map(({mark})=>mark.x+(mark.kind==="rule"?mark.width/2:.24)*mark.size);
  return {x:(Math.min(...xs)+Math.max(...xs))/2,y:group[0]!.mark.y};
}

function factorPath<M extends Mark>(a:Station<M>,b:Station<M>,change:Change,height?:(m:M)=>number){
  if(!change.distribution)return undefined;
  const entries=Object.entries(change.copy??{});
  if(entries.length!==1||!height||change.openAround||change.lowerAfterReflow)
    throw new LayoutGap("distribution","Choose exactly one follower with measured ink.");
  const [id,source]=entries[0]!;
  const single=(s:Station<M>,name:string)=>{
    const group=s.groups.get(name);
    if(group?.length!==1||group[0]!.mark.kind!=="glyph")
      throw new LayoutGap(name,"This distribution needs one named glyph per factor.");
    return group[0]!.mark;
  };
  const m=single(a,source),leader=single(b,source),end=single(b,id);
  for(const name of change.distribution.grouping)if(!a.groups.has(name)||b.groups.has(name)||!change.collect?.[name])
    throw new LayoutGap(name,"Name a grouping mark being removed.");
  const path:FactorBranch={m,leader,end,clearance:a.box.rise+m.y+.25*m.size,height:height(m)};
  if(!(path.height>0))throw new LayoutGap(id,"Measure the height of the common factor.");
  return {id,source,path,grouping:change.distribution.grouping};
}

function transition<M extends Mark>(a:Station<M>,b:Station<M>,change:Change,same:(a:M,b:M)=>boolean,height?:(m:M)=>number) {
  const factor=factorPath(a,b,change,height);
  const source=a.marks, target=b.marks;
  const hinge=change.openAround ? anchor(b,change.openAround,"opening") : undefined;
  const drop=change.lowerAfterReflow;
  const readable=change.readable;
  if(readable&&(change.distribution||change.backward||change.release||!readable.during.trim()||
      (readable.kind==="receive-copy"?(!drop||!hinge||change.collect||change.split):!!(drop||hinge||change.copy))))
    throw new LayoutGap("frame","Explain one forward frame replacement or one copy with a raised sign.");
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
      if(!same(from,to))
        throw new LayoutGap(part,"Changing ink needs separate names for the two roles.");
      if(readable){
        // Keep the traveling numerator and its sign above the passing
        // differential. The second frame arrives only in the vacancy.
        const receive=readable.kind==="receive-copy";
        const crosses=receive&&(part===change.openAround||part===drop);
        const lift=crosses?Math.max(0,from.y+a.box.rise/2)+.2:0;
        return {key,part,mark,pose(p:number){
          if(copy){
            const t=smooth((p-.445)/.185);
            return {x:to.x,y:to.y+.14*(1-t),sx:to.size*width(to),sy:to.size,opacity:t};
          }
          const t=receive?smooth((p-.12)/.38):smooth((p-.24)/.46);
          const down=crosses?smooth((p-.46)/.25):t;
          return {x:mix(from.x,to.x,t),y:mix(from.y,to.y,down)-lift*(smooth(p/.12)-down),
            sx:mix(from.size*width(from),to.size*width(to),t),
            sy:mix(from.size,to.size,t),opacity:1};
        }};
      }
      if(factor)return {key,part,mark,pose(p:number){
        const frame=sampleKpLessonCanonicalDistributionMotion(p);
        const t=part===factor.source?frame.leaderProgress:frame.addendReflowProgress;
        const position=part===factor.id?branch(factor.path,frame):
          {x:mix(from.x,to.x,t),y:mix(from.y,to.y,t),opacity:1};
        return {...position,sx:mix(from.size*width(from),to.size*width(to),t),sy:mix(from.size,to.size,t)};
      }};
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
    if(factor?.grouping.includes(part))return {key,part,mark,pose(p:number){
      return {x:mark.x,y:mark.y,sx:mark.size*width(mark),sy:mark.size,
        opacity:1-branch(factor.path,sampleKpLessonCanonicalDistributionMotion(p)).opacity};
    }};
    const growing=!!to;
    const pivot=growing ? anchor(a,change.split?.[part],part) : anchor(b,change.collect?.[part],part);
    if(readable?.kind==="replace-frame")return {key,part,mark,pose(p:number){
      // Retire the old reading as a unit before its survivors move.
      // A legible replacement enters around them after they settle.
      const t=growing?smooth((p-.7)/.28):1-smooth(p/.24);
      const travel=smooth((p-.24)/.46);
      const x=mix(mark.x,pivot.x,growing?1-travel:travel);
      return {x,y:mark.y+(growing?.14:-.14)*(1-t),sx:mark.size*width(mark),sy:mark.size,opacity:t};
    }};
    return {key,part,mark,pose(p:number){
      // Ink that changes name is collected before the replacement opens.
      // Both directions evaluate this same path, including interruption.
      const t=smooth(growing ? (p-.32)/.47 : (.56-p)/.41);
      return {x:mix(pivot.x,mark.x,t),y:mix(pivot.y,mark.y,t),sx:t*mark.size*width(mark),sy:t*mark.size,opacity:t>0?1:0};
    }};
  });
}

export function proofBounds(proof:Proof,boxes:readonly Pick<Sheet<Mark>,"width"|"rise"|"depth">[]){
  const width=Math.max(...boxes.map(b=>b.width))+.7;
  const rise=Math.max(...boxes.map(b=>b.rise))+.24+(proof.moves.some(m=>m.distribution||m.readable)?.55:0);
  const depth=Math.max(...boxes.map(b=>b.depth))+.24;
  return {width,rise,depth};
}

export function proofTracks<M extends Mark>(proof:Proof,layout:(n:N)=>Sheet<M>,same:(a:M,b:M)=>boolean,height?:(m:M)=>number){
  const n=proof.moves.length;
  if(!n||proof.steps.length!==n+1||proof.moves.some(m=>!(m.ms>0&&Number.isFinite(m.ms))))
    throw new LayoutGap(proof.id,"Provide a positive interval for each adjacent pair of steps.");
  const states=proof.steps.map(step=>station(layout(step.notation)));
  const tracks=proof.moves.map((change,i)=>{
    const a=states[i]!,b=states[i+1]!;
    return change.backward?transition(b,a,change,same,height):transition(a,b,change,same,height);
  });
  const material=new Map<string,Material<M>>();
  for(const state of states)for(const [k,v] of state.marks){
    const prior=material.get(k)?.mark;
    if(prior&&!same(prior,v.mark))
      throw new LayoutGap(k,"A reused address must still carry its original ink.");
    material.set(k,v);
  }
  const {width,rise,depth}=proofBounds(proof,states.map(s=>s.box));
  function sample(p:number){
    if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("time","Choose a time in [0,1].");
    const i=Math.min(n-1,Math.floor(p*n));
    const t=p*n-i;
    return tracks[i]!.map(track=>({key:track.key,part:track.part,...track.pose(proof.moves[i]!.backward?1-t:t)}));
  }
  return {material,states,width,rise,depth,sample};
}
