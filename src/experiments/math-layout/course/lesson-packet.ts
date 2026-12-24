import { LayoutGap } from "../layout-values.ts";
import { levelFrom } from "./levels.ts";
import { allSteps,checkLesson,stepFor,type LessonSource } from "./lesson.ts";
import { keys } from "./orbit.ts";

function record(value:unknown,path:string,names:readonly string[]):Record<string,unknown>{
  if(!value||typeof value!=="object"||Array.isArray(value))
    throw new LayoutGap(path,"Supply an object with "+names.join(", ")+".");
  for(const key of Object.keys(value))if(!names.includes(key))
    throw new LayoutGap(path+"."+key,"Remove this unrecognized field.");
  for(const name of names)if(!Object.hasOwn(value,name))
    throw new LayoutGap(path+"."+name,"Add this required field.");
  return value as Record<string,unknown>;
}
function numeric(value:unknown,path:string){
  if(typeof value!=="number"||!Number.isFinite(value))throw new LayoutGap(path,"Supply a finite number.");
  return value;
}
function text(value:unknown,path:string){
  if(typeof value!=="string")throw new LayoutGap(path,"Supply a name from the lesson library.");
  return value;
}

const fields=["version","level","goal","steps","release","at"] as const;
const maxSize=4096;

export function parseSource(raw:string):LessonSource {
  if(raw.length>maxSize)throw new LayoutGap("source","Keep this lesson under 4096 characters.");
  let value:unknown;
  try {value=JSON.parse(raw);} catch {throw new LayoutGap("source","Use valid JSON with quoted field names.");}
  const plan=record(value,"lesson",fields);
  if(plan["version"]!==1)throw new LayoutGap("version","Choose lesson version 1.");
  const s=record(plan["release"],"release",keys);
  // All allowed field names in this small format are disjoint. JSON.parse
  // alone would silently keep the last of two conflicting declarations.
  const declared=raw.match(/"(?:[^"\\]|\\.)*"\s*:/g)??[];
  if(declared.length!==fields.length+keys.length)
    throw new LayoutGap("source","Declare each field only once.");
  const sequence:unknown=plan["steps"];
  if(!Array.isArray(sequence)||sequence.length>allSteps.length)
    throw new LayoutGap("steps","Choose an ordered list of at most "+allSteps.length+" steps.");
  const get=(key:typeof keys[number])=>numeric(s[key],"release."+key);
  return checkLesson({
    version:1,level:levelFrom(text(plan["level"],"level")),
    goal:stepFor(text(plan["goal"],"goal")),
    steps:sequence.map((entry:unknown,i)=>stepFor(text(entry,`steps[${i}]`))),
    at:numeric(plan["at"],"at"),release:{
      massKg:get("massKg"),rateNPerM:get("rateNPerM"),startM:get("startM"),speedMPerS:get("speedMPerS")
    }
  });
}
export function fromFragment(fragment:string){
  if(!fragment.startsWith("#")||fragment.length>3*maxSize+1)
    throw new LayoutGap("link","Open a complete link copied from the teacher view.");
  let raw:string;
  try {raw=decodeURIComponent(fragment.slice(1));}
  catch {throw new LayoutGap("link","The copied lesson is incomplete. Copy the entire link again.");}
  return parseSource(raw);
}

export function packetLink(source:LessonSource,view:"lesson"|"share"|"read"|"practice"){
  const page=view==="read"||view==="practice"?"share&read="+view:view;
  return "?view="+page+"#"+encodeURIComponent(JSON.stringify(checkLesson(source)));
}
