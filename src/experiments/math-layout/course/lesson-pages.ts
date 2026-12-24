import { cards,checkLesson,objectives,type LessonSource,type Step } from "./lesson.ts";
import { formula } from "./spring-math.ts";
import { address } from "./spring-run.ts";
import { free,horizon,type Spring } from "./orbit.ts";
import { coupled } from "./coupled.ts";
import { damped } from "./damped.ts";
import { forced } from "./forced.ts";
import { levels } from "./levels.ts";
import type { LessonBook,LessonPage } from "./lesson-reader.ts";
import { number } from "../night/dom.ts";

type Projection=Pick<LessonPage,"label"|"unit"|"value"|"math"|"fact"> & {parameters:Record<string,string>};
function projection(id:Step,s:Spring):Projection{
  const motion=free(s);
  const body={parameters:{view:"spring"},unit:"m",label:"Displacement",
    math:"",fact:"Free motion on a frictionless track.",value:(t:number)=>motion.at(t).x};
  switch(id){
    case "observe":return body;
    case "force":return {...body,math:formula(id),unit:"N",label:"Restoring force",
      value:t=>motion.at(t).restoring};
    case "energy":return {...body,math:formula(id),unit:"J",label:"Kinetic energy",
      fact:"Total energy stays at "+number(motion.initial.total,4)+" J.",value:t=>motion.at(t).kinetic};
    case "rate":return {...body,math:formula(id),unit:"m/s²",label:"Acceleration",value:t=>motion.at(t).a};
    case "frequency":return {...body,math:formula(id),fact:`One period takes ${number(motion.period,3)} s.`};
    case "solution":return {...body,math:formula(id),fact:"The release fixes the two coefficients."};
    case "loss":{
      const law=damped(s,.2);
      return {...body,parameters:{view:id,zeta:String(law.zeta)},fact:"With drag, each swing has a smaller peak.",value:t=>law.at(t).x};
    }
    case "drive":{
      const law=forced(s,0,1,1);
      return {...body,parameters:{view:id,zeta:"0",ratio:"1",strength:"1"},
        fact:"At resonance with no drag the peaks have no fixed upper bound.",value:t=>law.at(t).x};
    }
    case "modes":{
      const law=coupled(s,3);
      return {...body,parameters:{view:id,bridge:String(law.bridge)},label:"Second mass displacement",
        fact:"The first mass can set the second in motion.",value:t=>law.at(t).right.x};
    }
  }
}

export function bookFrom(source:LessonSource):LessonBook{
  const plan=checkLesson(source);
  const {release,goal,level,steps}=plan;
  const pages=steps.map(id=>{
    const {name,text}=cards[id];
    const {parameters,...trace}=projection(id,release);
    const link=address(release,0,new URLSearchParams({...parameters,level}));
    return {id,name,text,link,...trace};
  });
  const intro=`${levels[level].name} · ${number(release.massKg)} kg · ${number(release.rateNPerM)} N/m · Starts at ${number(release.startM)} m with ${number(release.speedMPerS)} m/s.`;
  return {title:objectives[goal],intro,pages,horizon,at:plan.at};
}
