import {LayoutGap} from "../layout-values.ts";

type Keyed={id:string;key:string};
type Row=Keyed&{value:number};
export const records=[
  {id:"L1",key:"A",value:2},{id:"L2",key:"B",value:9},{id:"L3",key:"A",value:4}
] as const;
export const rightRows=[
  {id:"R1",key:"A"},{id:"R2",key:"A"},{id:"R3",key:"A"}
] as const;
function identities(rows:readonly Keyed[]){
  if(rows.some(r=>!r.id.trim()||!r.key.trim())||new Set(rows.map(r=>r.id)).size!==rows.length)
    throw new LayoutGap("rows","Give each row a distinct identity and a nonempty key.");
}
export function means(input:readonly Row[]){
  identities(input);
  if(input.some(r=>!Number.isFinite(r.value)))throw new LayoutGap("value","Use finite measurements.");
  const keys=[...new Set(input.map(r=>r.key))];
  const summary=keys.map(key=>{
    const group=input.filter(r=>r.key===key);
    return {key,mean:group.reduce((s,r)=>s+r.value,0)/group.length,origins:group.map(r=>r.id)};
  });
  const aligned=input.map(r=>({id:r.id,...summary.find(g=>g.key===r.key)!}));
  return {summary,aligned};
}

export function pairs(left:readonly Keyed[],right:readonly Keyed[]){
  identities(left);
  identities(right);
  return left.flatMap(a=>right.filter(b=>a.key===b.key).map(b=>({left:a.id,right:b.id,key:a.key})));
}

type Version="v1"|"v2"|"v3";
type Snapshot={history:readonly Version[];head:Version;index:Version;working:Version};
type Change={kind:"edit";value:Version}|{kind:"stage"}|{kind:"commit"};
export const original:Snapshot={history:["v1"],head:"v1",index:"v1",working:"v1"};
export function change(state:Snapshot,event:Change):Snapshot{
  switch(event.kind){
    case "edit":return {...state,working:event.value};
    case "stage":return {...state,index:state.working};
    case "commit":{
      if(state.index===state.head)throw new LayoutGap("index","No staged change in this one-file example.");
      return {...state,history:[...state.history,state.index],head:state.index};
    }
  }
}
const edits:Change[]=[{kind:"edit",value:"v2"},{kind:"stage"},{kind:"edit",value:"v3"},{kind:"commit"}];
export const snapshots=edits.reduce<Snapshot[]>((steps,event)=>[...steps,change(steps.at(-1)!,event)],[original]);

// Two fixed invocations. Data records are passed between the two
// simulated processes. No string is executed and no filename is opened.
export function flow(route:"file"|"pipe",missing=false){
  const file=missing?"absent.txt":"readings.txt";
  const lines=missing?[]:records.map(r=>({id:r.id,text:r.key+" "+r.value}));
  const producer=route==="pipe";
  const args=producer?["grep","^A "]:["grep","^A ",file];
  const stdin=producer?lines:[];
  const read=producer?stdin:lines;
  const stdout=read.filter(l=>l.text.startsWith("A "));
  const stderr=missing?[{process:producer?"cat":"grep",file}]:[];
  return {producer:producer?["cat",file]:null,args,stdin,read,stdout,stderr};
}
