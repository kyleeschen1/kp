import { LayoutGap } from "../layout-values.ts";
import { levelFrom } from "./levels.ts";
import { allSteps,checkLesson,stepFor,type LessonSource } from "./lesson.ts";
import { keys } from "./orbit.ts";
import { sourceFields,countFields,record,decoded,text,numeric } from "./author-source.ts";

const fields=["version","level","goal","steps","release","at"] as const;

export function parseSource(raw:string):LessonSource {
  const plan=sourceFields(raw,fields);
  if(plan["version"]!==1)throw new LayoutGap("version","Choose lesson version 1.");
  const s=record(plan["release"],"release",keys);
  countFields(raw,fields.length+keys.length);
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
export function fromFragment(fragment:string){return parseSource(decoded(fragment));}

export function packetLink(source:LessonSource,view:"lesson"|"share"|"read"|"practice"){
  const page=view==="read"||view==="practice"?"share&read="+view:view;
  return "?view="+page+"#"+encodeURIComponent(JSON.stringify(checkLesson(source)));
}
