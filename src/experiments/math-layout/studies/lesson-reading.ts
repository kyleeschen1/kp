import {mathML} from "../face/reading.ts";
import {bookFrom} from "../course/lesson-pages.ts";
import type {LessonBook,LessonPage} from "../course/lesson-reader.ts";
import {differentRelease,predict} from "../course/spring-questions.ts";
import {free,type Spring} from "../course/orbit.ts";
import {number} from "../night/dom.ts";
import {LayoutGap} from "../layout-values.ts";
import {library,objectUrl} from "./inventory.ts";
import {encode,type Route} from "./lesson-request.ts";

export const describe=(s:Spring)=>number(s.massKg)+" kg · Stiffness "+number(s.rateNPerM)+
  " N/m · Start at "+number(s.startM)+" m with velocity "+number(s.speedMPerS)+" m/s.";
export function localBook(plan:Route):LessonBook{
  const source=bookFrom(plan.lesson),motion=free(plan.lesson.release);
  const pages=plan.named.map(({step:id,name,object,role}):LessonPage=>{
    const original=source.pages.find(page=>page.id===id);
    if(original)return original;
    const entry=library.select(object,role).entry;
    const link=objectUrl(object,role);
    if(id==="component"){
      return {id,name,link,label:"Signed velocity",unit:"m/s",value:t=>motion.at(t).v,
        text:"Call the unit vector pointing right u. The number v is signed. The vector V tells us which way the mass moves and how fast.",
        math:mathML(entry.forms[0][1],true),
        fact:"Point u to the left instead. Both u and v reverse sign, so the physical velocity stays the same."};
    }
    if(id==="contrast"){
      const goal=source.pages.find(page=>page.id===plan.brief.goal)!;
      return {...goal,id,name,link,text:entry.limit,
        fact:"The plotted motion still uses the same frictionless track with no external drive."};
    }
    throw new LayoutGap(id,"A checked reading needs its own explanation.");
  });
  return {...source,title:plan.task.goal,intro:describe(plan.lesson.release)+" Right is positive. The track is frictionless.",pages};
}
export function problem(plan:Route,variant=0){
  const release=variant===0?plan.lesson.release:differentRelease(plan.lesson.release,variant);
  return {release,item:predict({...plan.lesson,release})};
}
export function lessonLink(route:Route,step:string,at:number){
  if(!route.named.some(row=>row.step===step)||!Number.isInteger(at)||at<0||at>1000)
    throw new LayoutGap("reading","Use a step and a time within the checked reading.");
  return "?"+new URLSearchParams({view:"teaching",read:"student",step,at:String(at)})+"#"+encode(route);
}
