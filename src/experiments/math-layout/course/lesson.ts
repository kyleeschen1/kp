import { LayoutGap } from "../layout-values.ts";
import { explanations,levels,sectionOrder,skills,type Level,type Section,type Skill } from "./levels.ts";
import { keys,standard,type Spring } from "./orbit.ts";
import { release } from "./spring-run.ts";

export const studies=["loss","drive","modes"] as const;
export type Study=typeof studies[number];
export type Step=Section|Study;
export const allSteps:readonly Step[]=[...sectionOrder,...studies];
export const objectives={
  observe:"Predict the next reversal",
  force:"Explain the direction of the pull",
  energy:"Find where the speed is greatest",
  rate:"Relate the slopes of the graphs",
  frequency:"Predict the period",
  solution:"Reconstruct the motion from its release",
  loss:"Account for the missing energy",
  drive:"Recognize the resonant case",
  modes:"Reconstruct the pair from its two motions"
} satisfies Record<Step,string>;
const extensions:Record<Study,{name:string;text:string;uses:Skill[];after:Step[]}>={
  loss:{name:"Add a little drag",uses:["signs"],after:["observe"],
    text:"Use a damping ratio of 0.2. Drag always opposes motion. Each crossing of the center is slower than the last, even though the spring has the same stiffness."},
  drive:{name:"Match the natural frequency",uses:["signs"],after:["loss"],
    text:"Remove the drag and push with a peak force of 1 N at the natural frequency. Each cycle adds to the driven motion. Compare the size of the first swing with the last."},
  modes:{name:"Add a second mass",uses:["signs"],after:["observe"],
    text:"Connect an identical mass at rest using a 3 N/m spring. The common motion leaves the middle spring relaxed. Opposite motion deforms it and oscillates faster."}
};
export const cards:Record<Step,{name:string;text:string;uses:readonly Skill[];after:readonly Step[]}>={...explanations,...extensions};
export type LessonSource=Readonly<{
  version:1;goal:Step;level:Level;steps:readonly Step[];release:Spring;at:number;
}>;

export function stepFor(value:string){
  if(!Object.hasOwn(cards,value))throw new LayoutGap("step","Select a listed explanation.");
  return value as Step;
}

export function dependencies(id:Step,level:Level):readonly Step[]{
  if(id==="modes"||id==="drive"||id==="loss"){
    // A quantitative comparison first establishes the quantities it uses.
    const advanced=level==="engineering"||level==="equation";
    const context:Step[]=level==="observe"?[]:level==="energy"?["energy"]:
      advanced?["solution"]:["rate"];
    return [...cards[id].after,...context];
  }
  return cards[id].after;
}
export function required(goal:Step,level:Level) {
  const result=new Set<Step>();
  function include(id:Step){
    if(result.has(id))return;
    result.add(id);
    for(const next of dependencies(id,level))include(next);
  }
  include(goal);
  return allSteps.filter(id=>result.has(id));
}

export function suggested(goal:Step="solution",level:Level="equation"):LessonSource{
  return {version:1,level,goal,steps:required(goal,level),release:standard,at:98};
}

export function shift(steps:readonly Step[],step:Step,direction:-1|1) {
  const i=steps.indexOf(step);
  if(i===-1||i+direction<0||i+direction>=steps.length)
    throw new LayoutGap("steps","Move a listed step within the sequence.");
  const result=[...steps];
  result[i]=result[i+direction]!;
  result[i+direction]=step;
  return result;
}

export function checkLesson(plan:LessonSource):LessonSource{
  const {steps,level,goal,at}=plan;
  if(plan.version!==1)throw new LayoutGap("version","Use lesson format 1.");
  if(!Object.hasOwn(levels,level))throw new LayoutGap("level","Choose a listed background.");
  stepFor(goal);
  if(!Number.isInteger(at)||at<0||at>1000)throw new LayoutGap("at","Use an integer clock position from 0 to 1000.");
  // A release must be reproducible by the student's controls, including their grid.
  const input=new URLSearchParams();
  for(const k of keys)input.set(k,String(plan.release[k]));
  const settings=release(input);
  if(!settings.startM&&!settings.speedMPerS)
    throw new LayoutGap("release","Give the first mass a displacement or a velocity so the lesson has motion.");
  const known:readonly Skill[]=levels[level].knows;
  const seen=new Set<Step>();
  for(const [i,key] of steps.entries()){
    const id=stepFor(key),card=cards[id],path=`steps[${i}]`;
    if(seen.has(id))throw new LayoutGap(path,"Keep one copy of “"+card.name+"”.");
    const missing=card.uses.filter(k=>!known.includes(k));
    if(missing.length)throw new LayoutGap(path,"“"+card.name+"” assumes "+missing.map(k=>skills[k]).join(" and ")+". Change the background or goal.");
    for(const dep of dependencies(id,level))if(!seen.has(dep)){
      const action=steps.includes(dep)?"Move":"Add";
      throw new LayoutGap(path,action+" “"+cards[dep].name+"” before “"+card.name+"”.");
    }
    seen.add(id);
  }
  if(!seen.has(goal))throw new LayoutGap("goal","Include “"+cards[goal].name+"” to reach this goal.");
  return Object.freeze({version:1,goal,level,steps:Object.freeze([...steps]),release:settings,at});
}
