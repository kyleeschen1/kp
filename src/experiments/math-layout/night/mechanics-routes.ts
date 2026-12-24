import {LayoutGap} from "../layout-values.ts";
import {accumulate,collision,routeRequirements} from "./net-force.ts";

export type Method="areas"|"integrate";
type Skill="signed arithmetic"|"rectangle area"|"force and time"|"signed area"|"arrows"|
  "impulse and momentum"|"vector addition"|"sample bounds"|"definite integral"|"power rule"|"integrating components"|
  "fundamental theorem of calculus";
type Lesson={
  provenance:"Reuse"|"Adapt"|"New"; title:string; text:string;
  needs:readonly Skill[]; teaches:readonly Skill[];
};

const [first,second]=collision;
const parts=accumulate(3,{calculus:false,vectors:true},false);
if(parts.kind!=="vector")throw new LayoutGap("collision","This lesson needs both impulse components.");
const total=`(${parts.x}, ${parts.y}) N·s`;
export const inventory={
  direction:{
    provenance:"New", title:"Draw two arrows",
    text:`A puck at rest gets a push of ${first.x} N to the right for ${first.end-first.start} s, then ${second.y} N upwards for ${second.end-second.start} s. Each push is the entire net force. Sketch those directions. Which push can change the motion to the right?`,
    needs:["force and time"],teaches:["arrows"]
  },
  components:{
    provenance:"Reuse",title:"Keep the first change",
    text:"Read each arrow as a pair, right first and up second. For a constant mass, momentum is mass times velocity. Take this rule as given here. A steady push changes momentum along each axis by force times duration. Add the signed changes on each axis separately.",
    needs:["arrows","signed arithmetic","force and time"],teaches:["impulse and momentum","vector addition"]
  },
  rectangles:{
    provenance:"Adapt", title:"Read each rectangle",
    text:`In each strip of the force plot, multiply height by width. Count a strip below zero as negative. The second push adds zero horizontally, so the first change survives. Add (2, 0) and (0, 6) to get ${total}. Try subdividing. Each strip is flat, so even the widest rectangles fit exactly.`,
    needs:["impulse and momentum","rectangle area","vector addition"],teaches:["signed area"]
  },
  integrals:{
    provenance:"Adapt",title:"Integrate one direction at a time",
    text:`Use the momentum law dp/dt = F on each open interval. Integrate each component from 0 to 1 and then 1 to 3. Fₓ contributes 2 then 0, Fᵧ contributes 0 then 6. The signed areas give ${total}. At the switch the force jumps, with no instantaneous kick. Momentum stays continuous.`,
    needs:["impulse and momentum","definite integral","fundamental theorem of calculus","vector addition"],teaches:["signed area","integrating components"]
  },
  sample:{
    provenance:"New",title:"What if the top slopes?",
    text:"For a rising force, draw one rectangle using the height at the start of each second and another using the height at the end. The first set gives a lower bound and the second an upper bound. Narrower strips can tighten the bounds.",
    needs:["signed area","rectangle area"],teaches:["sample bounds"]
  },
  vary:{
    provenance:"New",title:"What if the top slopes?",
    text:"For a varying force, the integral still applies. If Fₓ = 2t N with t in seconds, the change in the first second is [t²] from 0 to 1, or 1 N·s. A rectangle using the final height gives 2 N·s. Knowing the whole force law lets us recover the exact area.",
    needs:["integrating components","power rule"],teaches:[]
  }
} as const satisfies Record<string,Lesson>;

type Stop=keyof typeof inventory;
const shared=["signed arithmetic","force and time","rectangle area"] as const;
export const routes={
  areas:{
    sequence:["direction","components","rectangles","sample"], assumed:shared,
    permitted:"Sketches, unit squares and arithmetic by hand",
    deferred:["definite integral","power rule","integrating components","fundamental theorem of calculus"],
    check:"bounds"
  },
  integrate:{
    sequence:["direction","components","integrals","vary"],assumed:[...shared,"definite integral","power rule","fundamental theorem of calculus"],
    permitted:"Sketches, the momentum law and polynomial integration by hand",
    deferred:["sample bounds"],check:"exact"
  }
} as const;
const fresh="Start with momentum (−1, 2) N·s. A fresh net force acts only upwards. Its strength rises as 3t² newtons from t = 0 to 2 seconds.";
const questions={
  bounds:{text:fresh+" Bound the upward change using one-second strips. Explain the bounds and give the possible final momenta.",
    assesses:["sample bounds","vector addition"]},
  exact:{text:fresh+" Find the exact final momentum. How far off is a single rectangle using the final height?",
    assesses:["power rule","integrating components","vector addition"]}
} as const;

type Check=keyof typeof questions;
export function compose(method:Method,sequence:readonly Stop[]=routes[method].sequence,check:Check=routes[method].check){
  const settings=routes[method];
  const ready=new Set<string>(settings.assumed);
  const forbidden=new Set<string>(settings.deferred);
  function requireSkills(id:string,list:readonly string[]){
    for(const item of list)if(!ready.has(item)||forbidden.has(item))
      throw new LayoutGap(method+"."+id,"Missing or deferred prerequisite · "+item);
  }
  const readings=sequence.map(id=>{
    const lesson=inventory[id];
    requireSkills(id,lesson.needs);
    for(const skill of lesson.teaches){
      if(forbidden.has(skill))throw new LayoutGap(method+"."+id,"Deferred skill · "+skill);
      ready.add(skill);
    }
    return {id,...lesson};
  });
  const calculus=method==="integrate";
  requireSkills("impulse",routeRequirements({vectors:true,calculus}));
  requireSkills(check,questions[check].assesses);
  return {method,assumed:settings.assumed,permitted:settings.permitted,deferred:settings.deferred,
    readings,demo:`?view=impulse&vectors=1&calculus=${Number(calculus)}&at=1000`,
    check:{id:check,...questions[check]}};
}

// The same force law supplies two independently revealable marking guides.
export function solution(check:Check){
  const height=(t:number)=>3*t*t;
  const low=height(0)+height(1),high=height(1)+height(2);
  if(check==="bounds")return {low,high,text:`The upward change lies between ${low} and ${high} N·s. Left heights 0 and 3 underestimate each strip and right heights 3 and 12 overestimate it. Each strip is one second wide. Add the starting momentum. The horizontal component stays at −1 and the final vertical component lies between ${2+low} and ${2+high} N·s.`};
  const exact=2**3-0**3,over=height(2)*2-exact;
  return {exact,over,text:`Evaluate t³ at 2 and 0. The change is (0, ${exact}) N·s, giving final momentum (−1, ${2+exact}) N·s. A single rectangle gives 12 × 2 = 24 N·s upwards, ${over} N·s too much.`};
}
