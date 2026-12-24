import { LayoutGap } from "../layout-values.ts";

function object(value:unknown):value is Record<string,unknown>{
  return value!==null&&typeof value==="object"&&!Array.isArray(value);
}
export function record(value:unknown,path:string,names:readonly string[]):Record<string,unknown>{
  if(!object(value))
    throw new LayoutGap(path,"Supply an object with "+names.join(", ")+".");
  for(const key of Object.keys(value))if(!names.includes(key))
    throw new LayoutGap(path+"."+key,"Remove this unrecognized field.");
  for(const name of names)if(!Object.hasOwn(value,name))
    throw new LayoutGap(path+"."+name,"Add this required field.");
  return value;
}
export function numeric(value:unknown,path:string){
  if(typeof value!=="number"||!Number.isFinite(value))throw new LayoutGap(path,"Supply a finite number.");
  return value;
}
export function text(value:unknown,path:string){
  if(typeof value!=="string")throw new LayoutGap(path,"Supply a name from the lesson library.");
  return value;
}

const maxSize=4096;

export function sourceFields(raw:string,fields:readonly string[]){
  if(raw.length>maxSize)throw new LayoutGap("source","Keep this lesson under 4096 characters.");
  let value:unknown;
  try {value=JSON.parse(raw);} catch {throw new LayoutGap("source","Use valid JSON with quoted field names.");}
  return record(value,"lesson",fields);
}
export function countFields(raw:string,size:number){
  // All allowed field names in this small format are disjoint. JSON.parse
  // alone would silently keep the last of two conflicting declarations.
  const declared=raw.match(/"(?:[^"\\]|\\.)*"\s*:/g)??[];
  if(declared.length!==size)
    throw new LayoutGap("source","Declare each field only once.");
}

export function decoded(fragment:string){
  if(!fragment.startsWith("#")||fragment.length>3*maxSize+1)
    throw new LayoutGap("link","Open a complete link copied from the teacher view.");
  let raw:string;
  try {raw=decodeURIComponent(fragment.slice(1));}
  catch {throw new LayoutGap("link","The copied lesson is incomplete. Copy the entire link again.");}
  return raw;
}

type Dependencies<K>={name:string;missing:readonly string[];after:readonly K[]};

// A teacher may include an optional detour or review a familiar prerequisite.
// Validate in reading order so a repair points to the first ungrounded step.
export function sequence<K extends string>(steps:readonly K[],goal:K,at:number,
  needs:(id:K)=>Dependencies<K>,familiar:readonly K[]=[]){
  if(!Number.isInteger(at)||at<0||at>1000)throw new LayoutGap("at","Use an integer clock position from 0 to 1000.");
  const seen=new Set<K>();
  for(const [i,key] of steps.entries()){
    const {name,missing,after}=needs(key),path=`steps[${i}]`;
    if(seen.has(key))throw new LayoutGap(path,"Keep one copy of “"+name+"”.");
    if(missing.length)throw new LayoutGap(path,"“"+name+"” assumes "+missing.join(" and ")+". Change the background or goal.");
    for(const dep of after)if(!familiar.includes(dep)&&!seen.has(dep)){
      const action=steps.includes(dep)?"Move":"Add";
      throw new LayoutGap(path,action+" “"+needs(dep).name+"” before “"+name+"”.");
    }
    seen.add(key);
  }
  if(!seen.has(goal))throw new LayoutGap("goal","Include “"+needs(goal).name+"” to reach this goal.");
  return Object.freeze([...steps]);
}
