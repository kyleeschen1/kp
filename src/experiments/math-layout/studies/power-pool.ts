import {checkedGrid,monomial,type Spot} from "../course/power-grid.ts";
import {pieceTracks} from "../course/piece-tracks.ts";
import {proofTracks,proofBounds,type Proof} from "../course/proof-tracks.ts";
import type {Piece,Box} from "../face/box.ts";
import {LayoutGap} from "../layout-values.ts";
import {fingerprint,pencil,powerParts,type Typeface} from "./power-parts.ts";
import type {Plan,Poses} from "./shared-proof.ts";

export type Request=Readonly<{
  size:number;font:Typeface;gap:number;variable:"x"|"y";revision:number;
}>;
type Motion={sample:Plan["sample"]};
type Geometry=Readonly<{width:number;rise:number;depth:number;motion:Motion}>;
type Material=NonNullable<ReturnType<Plan["material"]["get"]>>;
export type Cell=Readonly<{
  spot:Spot;proof:Proof;geometry:Geometry;
  marks:ReadonlyMap<string,Material>;
  drawings:ReadonlyMap<string,string>;
}>;
export type Mode="direct"|"shared";

function validate(spec:Request){
  const {size,font,gap,variable,revision}=spec;
  checkedGrid(size,"all",1,2);
  if(!Number.isSafeInteger(revision)||revision<1||!["x","y"].includes(variable))
    throw new LayoutGap("source","Choose one checked revision and its variable.");
  if(!Number.isFinite(gap)||gap<0||gap>1||Object.is(gap,-0)||!Object.hasOwn(fingerprint,font))
    throw new LayoutGap("metrics","Choose a known face and an exact gap of zero to one em.");
}

// For these two split/collection moves the sampler consumes only ordered
// names, centered coordinates, scale and the transition links. A different
// motif may also depend on ink bounds, envelope height or an assembly.
function identify(proof:Proof,boxes:Box[]){
  if(proof.moves.some(move=>Object.keys(move).some(k=>!["split","collect","ms"].includes(k))))
    throw new LayoutGap(proof.id,"Prepare a separate correspondence for this motion.");
  const marks=new Map<string,Material>();
  const placement=boxes.map(b=>b.marks.map(m=>{
    if(m.kind!=="glyph"||m.assembly||m.roles.length!==1)
      throw new LayoutGap(m.id,"Use the measured monomial roles.");
    const key=m.occurrence,role=m.roles[0]!,prior=marks.get(key)?.mark;
    if(prior&&(prior.kind!=="glyph"||prior.glyph.id!==m.glyph.id))
      throw new LayoutGap(key,"A role changes optical form within its own proof.");
    const x=m.x-b.width/2;
    marks.set(key,{key,part:role,mark:{...m,x}});
    return [key,role,x,m.y,m.size,m.level];
  }));
  return {marks,placement};
}
function build(spec:Request,mode:Mode){
  const {size,font,gap,variable}=spec;
  const shared=mode==="shared";
  const layouts=new Map<string,Geometry>(),motions=new Map<string,Motion>();
  const shapes=new Map<string,string>();
  const fragments=powerParts(font,gap,shared);
  const original=!shared&&font==="equation"&&gap===0;
  let shapesRead=0;
  function ready(spot:Spot):Cell{
    const proof=monomial(spot,variable);
    function outlines(marks:Plan["material"]){
      const d=new Map<string,string>();
      for(const [key,{mark}] of marks){
        if(mark.kind!=="glyph")throw new LayoutGap(key,"Expected a power-grid glyph.");
        const id=mark.glyph.id;
        let shape=shapes.get(id);
        if(!shape){
          shape=pencil(font,mark);shapesRead++;
          if(shared)shapes.set(id,shape);
        }
        d.set(key,shape);
      }
      return d;
    }
    if(original){
      const plan=pieceTracks(proof);
      const {width,rise,depth}=plan;
      return {spot,proof,geometry:{width,rise,depth,motion:{sample:plan.sample}},marks:plan.material,drawings:outlines(plan.material)};
    }
    const boxes=proof.steps.map(step=>fragments.layout(step.notation));
    const {marks,placement}=identify(proof,boxes);
    // The namespace is one exact edition, font fingerprint and gap. Keep
    // the complete numeric signature without rounding or a lossy digest.
    const key=shared?JSON.stringify([proof.moves,placement]):"";
    const layout=shared?JSON.stringify(boxes.map(b=>[b.width,b.rise,b.depth]))+key:"";
    let geometry=layouts.get(layout);
    if(!geometry){
      let motion=motions.get(key);
      if(!motion){
        let i=0;
        const plan=proofTracks<Piece>(proof,()=>boxes[i++]!,(a,b)=>
          a.kind==="glyph"&&b.kind==="glyph"&&a.glyph.id===b.glyph.id);
        motion={sample:plan.sample};
        if(shared)motions.set(key,motion);
      }
      geometry={...proofBounds(proof,boxes),motion};
      if(shared)layouts.set(layout,geometry);
    }
    return {spot,proof,geometry,marks,drawings:outlines(marks)};
  }
  const cells=Array.from({length:size**2},(_,i)=>ready({m:1+Math.floor(i/size),n:2+i%size}));
  return {cells,counts:{
    marks:cells.reduce((n,c)=>n+c.marks.size,0),outlines:shapesRead,
    parts:original?0:fragments.count(),layouts:shared?layouts.size:cells.length,motions:shared?motions.size:cells.length
  }};
}

export type Board=ReturnType<typeof build>;

// Each pool belongs to one teacher's source. Only two exact presentations of
// its current revision stay warm. Existing readers own their old snapshot.
export function powerPool(){
  const warm=new Map<string,Board>();
  let latest=0,bound:Request["variable"]|undefined;
  function acquire(request:Request,mode:Mode){
    const spec=Object.freeze({...request});
    validate(spec);
    if(latest>spec.revision||latest===spec.revision&&bound!==spec.variable)
      throw new LayoutGap("revision","Reject a stale or conflicting variable binding. Request a new revision.");
    const key=JSON.stringify([spec.revision,spec.variable,spec.font,fingerprint[spec.font],spec.gap,spec.size]);
    const prior=mode==="shared"?warm.get(key):undefined;
    const board=prior??build(spec,mode);
    if(latest!==spec.revision){warm.clear();latest=spec.revision;bound=spec.variable;}
    if(mode==="shared"){
      warm.delete(key);
      warm.set(key,board);
      if(warm.size>2)warm.delete(warm.keys().next().value!);
    }
    let alive=true;
    return {spec,warm:!!prior,read(){
      if(!alive)throw new LayoutGap("reader","This table has been released.");
      return board;
    },release(){alive=false;}};
  }
  return {acquire,size:()=>warm.size,clear:()=>warm.clear()};
}

export type Offset="together"|"row"|"each";
export function localTime(t:number,index:number,size:number,offset:Offset){
  if(!(t>=0&&t<=1))throw new LayoutGap("time","Choose a time in this step.");
  if(offset==="together")return t;
  const f=offset==="row"?Math.floor(index/size)/size:index/(size*size);
  return t-.8*f*t*(1-t);
}

// The map lives for one requested frame, bounded by the active cells. A
// delayed reader can share only the exact time of the same motion.
export function frameBatch<T extends {cell:Cell;index:number}>(items:T[],t:number,size:number,offset:Offset,
  project:(target:T,pose:Poses,time:number)=>void){
  const groups=new Map<Motion,Map<number,Poses>>();
  let samples=0;
  for(const target of items){
    const at=localTime(t,target.index,size,offset);
    const motion=target.cell.geometry.motion;
    let times=groups.get(motion);
    if(!times){times=new Map();groups.set(motion,times);}
    let pose=times.get(at);
    if(!pose){
      pose=motion.sample(at);
      times.set(at,pose);samples++;
    }
    project(target,pose,at);
  }
  return samples;
}
