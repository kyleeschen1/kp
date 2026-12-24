import {sampleKpLessonCanonicalDistributionMotion as fan} from "../../../animation/distribution-motion-profile.ts";
import {pieceTracks} from "../course/piece-tracks.ts";
import {extent} from "../face/box.ts";
import {part,row,type Proof,type ProofStep} from "../course/proof-tracks.ts";
import {number} from "../night/dom.ts";
import {distributionMs,splitMs} from "../lesson-time.ts";
import {LayoutGap} from "../layout-values.ts";
import {evaluateRow} from "./definition.ts";
import {type ArticleSource,explainsSquare,revision} from "./source.ts";
import {smooth} from "./corridor.ts";

type Plan=ReturnType<typeof pieceTracks>;
type Pose=ReturnType<Plan["sample"]>[number];
type Station="input"|"inner"|"power"|"factors"|"square"|"result";
type Step=ProofStep & {id:Station};
const between=(t:number,lo:number,hi:number)=>smooth((t-lo)/(hi-lo));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;

function sequence(s:ArticleSource){
  const {x,inner:v,result}=evaluateRow(s.input);
  const n=number(v),base=v<0?"("+v+")":String(v);
  const value=part("base",base),add=part("add",base),plus=part("plus","+");
  // A negative value takes its enclosing pair with it into both slots.
  // Positive values leave the call parentheses behind.
  const outer=(item:typeof value)=>v<0?row(part("prefix","f"),item):
    row(part("prefix","f("),item,part("end",")"));
  const innerCall="g("+x+")";
  const start:Step={id:"input",name:"Enter",notation:outer(part("call",v<0?"("+innerCall+")":innerCall)),
    reading:"f of g of "+number(x),explain:"Read the inner call first."};
  const inner:Step={id:"inner",name:"Add one",notation:outer(value),reading:"f of "+n,
    explain:"Adding one gives "+n+". This is the value to use twice."};
  const power:Step={id:"power",name:"Use twice",notation:row({base:value,sup:part("power","2")},plus,add),
    reading:"The square of "+n+", plus "+n,explain:"Square the first copy. Keep the second one for the addition."};
  const factors:Step={id:"factors",name:"Multiply",notation:row(value,part("times","×"),part("factor",base),plus,add),
    reading:n+" times "+n+" plus "+n,explain:"Both factors come from the first copy. The last "+n+" stays outside the product."};
  const square:Step={id:"square",name:"Square",notation:row(part("square",String(v*v)),plus,add),
    reading:number(v*v)+" plus "+n,explain:"The square gives "+number(v*v)+". The remaining addend is still "+n+"."};
  const end:Step={id:"result",name:"Return",notation:part("result",String(result)),
    reading:"Return "+number(result),explain:"Adding "+n+" gives "+number(result)+"."};
  const expand=explainsSquare(s);
  const steps=expand?[start,inner,power,factors,square,end]:[start,inner,power,square,end];
  const collect:Record<string,string>={prefix:"base"};
  if(v>=0)collect["end"]="plus";
  const proof:Proof={
    id:revision(s),attention:["base","factor","add"],steps,
    moves:[
      {ms:splitMs,collect:{call:"base"},split:{base:"call"}},
      {ms:distributionMs,collect,split:{power:"prefix",plus:"base"},copy:{add:"base"}},
      ...(expand?[{ms:distributionMs,collect:{power:"times"},split:{times:"power"},copy:{factor:"base"}},
        {ms:splitMs,collect:{base:"square",times:"square",factor:"square"},split:{square:"base"}}]:
        [{ms:splitMs,collect:{base:"square",power:"square"},split:{square:"base"}}]),
      {ms:splitMs,collect:{square:"result",plus:"result",add:"result"},split:{result:"square"}}
    ]
  };
  return {proof,steps};
}

function arithmetic(a:Pose[],b:Pose[],height:number){
  const after=new Map(b.map(m=>[m.key,m]));
  const before=new Set(a.map(m=>m.key));
  const arriving=b.filter(m=>!before.has(m.key));
  // Roll the complete operands through the same reserved column. Wait
  // until they clear before closing up f( ) or the unchanged right addend.
  return (p:number)=>{
    const roll=between(p,.12,.64),close=between(p,.64,.94);
    const result=a.map(m=>{
      const to=after.get(m.key);
      if(to)return {...m,x:mix(m.x,to.x,close),y:mix(m.y,to.y,close)};
      return {...m,y:m.y-height*roll,opacity:1-roll};
    });
    for(const m of arriving)result.push({...m,y:m.y+height*(1-roll),opacity:roll});
    return result;
  };
}

function duplicate(a:Pose[],b:Pose[],copy:"add"|"factor",lift:number,clear:number){
  const newSlot=new Map(b.map(m=>[m.key,m]));
  const left=new Map(a.filter(m=>m.part==="base").map(m=>[m.key,m]));
  const reserve=copy==="add"?["power","plus"]:["times"];
  const branch=b.filter(m=>m.part===copy).map(to=>{
    const key="base"+to.key.slice(copy.length),from=left.get(key),lead=newSlot.get(key);
    if(!from||!lead)throw new LayoutGap(to.key,"Keep both uses bound to the same operand.");
    return {from,lead,to};
  });
  return (p:number)=>{
    const {followerProgress:t,leaderProgress:l}=fan(p);
    const leave=1-between(p,.015,.21),shift=between(l,.18,.8);
    const separate=between(t,0,.25),across=between(t,.19,.74),land=between(t,.7,1);
    const reveal=between(t,.52,.83);
    const result=a.map(m=>{
      const to=newSlot.get(m.key);
      if(!to)return {...m,y:m.y-.25*(1-leave),opacity:leave};
      return {...m,x:mix(m.x,to.x,shift),y:mix(m.y,to.y,shift)};
    });
    for(const {from,lead,to} of branch){
      const origin=mix(from.x,lead.x,shift);
      result.push({...to,x:mix(origin,to.x,across),y:to.y-lift*(separate-land),
        opacity:between(separate,clear,1)});
    }
    for(const m of b)if(reserve.includes(m.part))
      result.push({...m,y:m.y+.12*(1-reveal),opacity:reveal});
    return result;
  };
}

export function valueMotion(s:ArticleSource){
  const {proof,steps}=sequence(s),base=pieceTracks(proof);
  const states=base.states.map((_,i)=>base.sample(i/proof.moves.length).filter(m=>m.opacity>0));
  const height=base.rise+base.depth;
  const moves=proof.moves.map((_,i)=>{
    const a=states[i]!,b=states[i+1]!;
    // The enclosing pair can be taller than the digit. Delay paint until
    // all ink of this copy, including its sign, has cleared the original.
    const box=extent(base.states[i]!.groups.get("base")?.map(m=>m.mark)??[]);
    const clear=(box.bottom-box.top+.05)/height;
    if(clear>=1)throw new LayoutGap("copy","Leave enough space above the complete operand.");
    switch(steps[i+1]!.id){
      case "power":return duplicate(a,b,"add",height,clear);
      case "factors":return duplicate(a,b,"factor",height,clear);
      default:return arithmetic(a,b,height);
    }
  });
  // The code trace has four named stops. Only its square operation has
  // internal steps. Allocate each the duration of its own existing motif.
  const second=proof.moves.slice(1,-1).reduce((sum,m)=>sum+m.ms,0);
  const intervals=[splitMs,second,splitMs];
  const duration=second+2*splitMs;
  const boundaries=[0,1];
  for(const m of proof.moves.slice(1,-1))boundaries.push(boundaries.at(-1)!+m.ms/second);
  boundaries[boundaries.length-1]=2;
  boundaries.push(3);
  function at(p:number){
    if(!(p>=0&&p<=1))throw new LayoutGap("time","Use a position in the numerical reading.");
    const beat=p*3;
    let i=0;
    while(i+1<boundaries.length&&boundaries[i+1]!<=beat)i++;
    const before=steps[i]!,after=steps[i+1];
    const t=after?(beat-boundaries[i]!)/(boundaries[i+1]!-boundaries[i]!):0;
    const active=t<.5?before:after!;
    return {before,after,active,i,t};
  }
  const plan:Plan={...base,rise:base.rise+height,depth:base.depth+height,sample(p){
    const {i,t}=at(p);
    return t===0?states[i]!:moves[i]!(t);
  }};
  const stops=steps.map((step,i)=>({id:step.id,name:step.name,p:boundaries[i]!/3}));
  return {proof,plan,at,intervals,duration,stops};
}
export type ValueMotion=ReturnType<typeof valueMotion>;

// An unfinished multiplication cannot transfer to a reading that skips
// it. Reopen the last common written statement in that case.
export function carry(from:ValueMotion,to:ValueMotion,p:number){
  const {before,after,t}=from.at(p);
  if(from.proof.steps.length===to.proof.steps.length)return p;
  const i=to.stops.findIndex(v=>v.id===before.id);
  if(i<0)return to.stops.find(v=>v.id==="power")!.p;
  const a=to.stops[i]!,b=to.stops[i+1];
  return b&&b.id===after?.id?mix(a.p,b.p,t):a.p;
}
