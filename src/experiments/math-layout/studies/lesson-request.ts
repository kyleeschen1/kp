import {LayoutGap} from "../layout-values.ts";
import {record,text,sourceFields,countFields,sequence} from "../course/author-source.ts";
import {type Skill,skills,levels} from "../course/levels.ts";
import {cards,checkLesson,required,type Step} from "../course/lesson.ts";
import {standard} from "../course/orbit.ts";
import {library} from "./inventory.ts";

export const goals=["observe","force","energy"] as const;
export const additions=["rate","component","contrast"] as const;
export const assumptions=["signs","algebra","energy","calculus","vectors"] as const satisfies readonly Skill[];
type Goal=typeof goals[number];
type Addition=typeof additions[number];
type Knows=typeof assumptions[number];
export type Brief={goal:Goal;knows:readonly Knows[];include:readonly Addition[]};
export const tasks={
  observe:{goal:"Predict the direction of the initial pull",assess:"direction",tests:"Choose the sign of the restoring force."},
  force:{goal:"Compute the restoring force",assess:"signed-force",tests:"Use stiffness and signed displacement to find force in newtons."},
  energy:{goal:"Find the maximum speed",assess:"speed",tests:"Convert the conserved energy into a speed at the center."}
} as const;
export const labels={rate:"Relate the rates",component:"Use the velocity vector",contrast:"Show a near miss"};
const order=["observe","component","force","rate","energy","contrast"] as const;
type LessonKey=typeof order[number];
type SourceKey=Extract<LessonKey,Step>;
const targets={
  observe:["spring.x","x"],force:["spring.force","force"],energy:["spring.energy","motion"],
  rate:["spring.equation","inertia"],component:["mechanics.component","signed"]
} as const;
const fields=["version","goal","assessment","steps"] as const;
const stepFields=["step","object","revision","role"] as const;
const briefFields=["goal","knows","include"] as const;

function select<K extends string>(keys:readonly K[],value:unknown,path:string){
  const key=keys.find(v=>v===value);
  if(!key)throw new LayoutGap(path,"Choose one of "+keys.join(", ")+".");
  return key;
}
function list<K extends string>(keys:readonly K[],value:unknown,path:string){
  if(!Array.isArray(value)||value.length>keys.length)throw new LayoutGap(path,"Supply a short list of named choices.");
  const result=value.map((v:unknown,i)=>select(keys,v,path+"["+i+"]"));
  if(new Set(result).size!==result.length)throw new LayoutGap(path,"List each choice once.");
  return Object.freeze(result);
}
export function brief(value:unknown):Brief{
  const v=record(value,"brief",briefFields);
  return Object.freeze({goal:select(goals,v["goal"],"goal"),knows:list(assumptions,v["knows"],"knows"),
    include:list(additions,v["include"],"include")});
}
export const presets=["observe","energy","calculus","engineering"] as const;
export function preset(level:typeof presets[number],goal:Goal=level==="observe"?"observe":"force"):Brief{
  const known:readonly Skill[]=levels[level].knows;
  const knows=assumptions.filter(s=>known.includes(s));
  return brief({goal,knows,include:additions.filter(s=>s==="component"?knows.includes("vectors"):
    s==="rate"?knows.includes("calculus"):false)});
}
function stepsFor(b:Brief){
  const needed=new Set<string>([...required(b.goal,"energy"),...b.include]);
  if(b.include.includes("rate"))required("rate","calculus").forEach(s=>needed.add(s));
  return order.filter(k=>needed.has(k));
}
function instruction(step:LessonKey,b:Brief){
  const [object,role]=targets[step==="contrast"?b.goal:step];
  const {entry}=library.select(object,role);
  const uses:readonly Skill[]=step==="component"?["algebra","vectors"]:step==="contrast"?[]:cards[step].uses;
  const after:readonly string[]=step==="component"?["observe"]:step==="contrast"?[b.goal]:cards[step].after;
  const name=step==="component"||step==="contrast"?labels[step]:cards[step].name;
  return {name,uses,after:after.map(k=>select(order,k,"requires")),
    binding:{step,object,revision:entry.revision,role}};
}

// This packet is data for a bounded planner. There is no author-supplied
// executable text, URL, arbitrary equation, choreography or answer key.
export function request(input:Brief){
  const b=brief(input);
  const options=stepsFor(b).map(k=>instruction(k,b));
  const ids=new Set<string>();
  for(const {binding} of options){
    for(const d of library.dependencies(binding.object))ids.add(d.id);
    ids.add(binding.object);
  }
  const inventory=[...ids].map(id=>{
    const {entry,outgoing,changes,check}=library.packet(id);
    return {id,revision:entry.revision,definition:entry.definition,assumption:entry.assumption,
      roles:entry.roles,forms:entry.forms,nearMiss:entry.limit,requires:outgoing,
      changes,readings:entry.readings,question:check.prompt};
  });
  return {version:1,brief:b,release:standard,task:tasks[b.goal],options,inventory,
    response:"Return version 1, goal, assessment and steps. Use every offered binding once in dependency order. Keep the given assessment."};
}
export function propose(input:Brief){
  const b=brief(input);
  return {version:1,goal:b.goal,assessment:tasks[b.goal].assess,steps:stepsFor(b).map(k=>instruction(k,b).binding)};
}

export function validate(input:Brief,raw:string){
  const b=brief(input),data=sourceFields(raw,fields);
  if(data["version"]!==1)throw new LayoutGap("version","Use proposal version 1.");
  if(data["goal"]!==b.goal)throw new LayoutGap("goal","Keep the requested learning goal.");
  const task=tasks[b.goal];
  if(data["assessment"]!==task.assess)
    throw new LayoutGap("assessment","The problem checks "+task.assess+". "+task.tests+" It does not assess the optional explanations.");
  const required=stepsFor(b);
  const items=data["steps"];
  if(!Array.isArray(items)||items.length>order.length)throw new LayoutGap("steps","Use the available lesson bindings.");
  countFields(raw,fields.length+items.length*stepFields.length);
  const bindings=items.map((item:unknown,i)=>{
    const path="steps["+i+"]",v=record(item,path,stepFields);
    const step=select(order,v["step"],path+".step");
    const {binding}=instruction(step,b);
    if(!required.includes(step))throw new LayoutGap(path+".step","Choose only the requested reasons and prerequisites.");
    for(const key of ["object","revision","role"] as const)
      if(text(v[key],path+"."+key)!==binding[key])
        throw new LayoutGap(path+"."+key,"Bind "+step+" to "+binding[key]+".");
    return binding;
  });
  const steps=sequence(bindings.map(v=>v.step),b.goal,0,step=>{
    const {name,uses,after}=instruction(step,b);
    return {name,after,missing:uses.filter(s=>!b.knows.some(k=>k===s)).map(k=>skills[k])};
  });
  for(const item of required)if(!steps.includes(item))throw new LayoutGap("steps","Include "+instruction(item,b).name+".");
  // Keep the canonical lesson checker responsible for the scalar spring
  // sequence. Independent vector and near-miss readings add no physical law.
  const core=steps.filter((s):s is SourceKey=>s!=="component"&&s!=="contrast");
  const lesson=checkLesson({version:1,goal:b.goal,steps:core,level:steps.includes("rate")?"calculus":
    b.goal==="observe"?"observe":"energy",release:standard,at:98});
  const proposal={version:1,goal:b.goal,assessment:task.assess,steps:bindings};
  const named=bindings.map(v=>({...v,name:instruction(v.step,b).name,
    use:v.step==="component"||v.step==="contrast"?"adapt":"reuse"}));
  return {brief:b,task,lesson,named,proposal};
}
export type Route=ReturnType<typeof validate>;
export function checkResponse(input:Brief,raw:string){
  try{return {kind:"reading",route:validate(input,raw)} as const;}
  catch(error){
    if(!(error instanceof LayoutGap))throw error;
    return {kind:"unsupported",path:error.path,reason:error.message} as const;
  }
}
export function recommend(b:Brief){return validate(b,JSON.stringify(propose(b)));}
export function shorter(b:Brief){return recommend({...b,include:[]});}
export function encode(route:Route){
  return encodeURIComponent(JSON.stringify({brief:route.brief,response:route.proposal}));
}
export function resume(source:string){
  const saved=sourceFields(source,["brief","response"]);
  const result=validate(brief(saved["brief"]),JSON.stringify(saved["response"]));
  countFields(source,2+briefFields.length+fields.length+stepFields.length*result.named.length);
  return result;
}
