import {kpLessonCanonicalDistributionMotionProfile as distribution,
  sampleKpLessonCanonicalDistributionMotion as fan} from "../../../animation/distribution-motion-profile.ts";
import {orders} from "../course/composition.ts";
import {pieceTracks} from "../course/piece-tracks.ts";
import {extent} from "../face/box.ts";
import {LayoutGap} from "../layout-values.ts";
import {smooth} from "./corridor.ts";

type Plan=ReturnType<typeof pieceTracks>;
type Pose=ReturnType<Plan["sample"]>[number];
// The words behind a mark and its inspection target need exactly the
// same placement, including a partially visible branch of the input.
export function workingEntries(plan:Plan,poses:ReturnType<Plan["sample"]>){
  return poses.filter(p=>p.opacity>0&&p.sy>0).map(p=>{
    const slot=plan.material.get(p.key);
    if(!slot||slot.mark.kind!=="glyph"||p.sx!==p.sy)
      throw new LayoutGap(p.key,"Locate a retained letter of this composition.");
    return {mark:{...slot.mark,x:p.x,y:p.y,size:p.sy},part:slot.part,alpha:p.opacity};
  });
}

const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const between=(p:number,a:number,b:number)=>smooth((p-a)/(b-a));
// Windows in this proof's own progress, independent of display size and
// input speed. Keep them tied to the events the reader is inspecting.
const receiveBoth={from:.565,to:.805};
export const scrollWindows=[
  {from:distribution.follower.start,to:distribution.settlement.nativeReady},
  receiveBoth
] as const;
function place(m:Pose,x:number,y:number,k=1):Pose{
  return {...m,x,y,sx:m.sx*k,sy:m.sy*k,opacity:k?1:0};
}

// This handoff is specific to the two bound uses in f after g. In particular
// the two parentheses around x survive as grouping marks, while their role
// changes. Matching by character across the whole equation would swap uses.
export function workingPlan(){
  const {sites,proof}=orders.fg,plan=pieceTracks(proof);
  const endpoints=[0,.5,1].map(p=>plan.sample(p).filter(m=>m.opacity>0));
  function role(state:number,name:string,expected:string){
    const group=endpoints[state]!.filter(m=>m.part===name);
    if(group.map(m=>plan.material.get(m.key)!.mark.symbol).join("")!==expected)
      throw new LayoutGap(name,"Bind the simple polynomial call and its declared replacement.");
    return group;
  }
  const input=role(0,sites[0]!.call,"g(x)");
  const outer=role(0,"outer","f("),end=role(0,"close",")")[0]!;
  const left=role(1,sites[0]!.call,"g(x)"),right=role(1,sites[1]!.call,"g(x)");
  const power=role(1,"power","2")[0]!,join=role(1,"join","+")[0]!;
  const bounds=extent(input.map(m=>plan.material.get(m.key)!.mark));
  const height=bounds.bottom-bounds.top;
  const uses=sites.map(site=>({
    before:role(1,site.call,"g(x)"),after:role(2,site.body,"(x+1)")
  }));
  for(const use of uses)for(const [a,b] of [[1,0],[2,1],[3,4]] as const){
    const from=plan.material.get(use.before[a]!.key)!.mark,to=plan.material.get(use.after[b]!.key)!.mark;
    if(from.kind!=="glyph"||to.kind!=="glyph"||from.glyph.id!==to.glyph.id||from.size!==to.size)
      throw new LayoutGap(from.occurrence,"Preserve the argument and both compatible enclosing forms.");
  }

  const excursion=height+.55;
  const elevation=(fork:number)=>1-(2*fork-1)**4;
  // Center the two branches as a group in a compact passage. The same
  // follower motion drives both the SVG placement and the individual marks.
  function balance(position:number){
    if(position<=0||position>=.5)return 0;
    return elevation(fan(position*2).followerProgress)*excursion/2;
  }
  function duplicate(p:number,continuous:boolean){
    const {leaderProgress:lead,followerProgress:fork,followerOpacity}=fan(p);
    const peel=1-between(p,.035,.29);
    const shift=continuous?between(lead,.11,.8):between(lead,.2,.83);
    const leader=input.map((m,i)=>place(m,mix(m.x,left[i]!.x,shift),m.y));
    const follow=continuous?leader[0]!.x-input[0]!.x:0;
    // Lift clear before crossing the exponent. The shared follower clock
    // still determines the departure, reunion and final hold.
    const across=continuous?between(fork,.055,.94):between(fork,.18,.73);
    const lift=continuous?elevation(fork):between(fork,0,.23)*(1-between(fork,.69,1));
    const follower=right.map((m,i)=>({
      ...m,x:mix(leader[i]!.x,m.x,across),y:m.y-lift*excursion,opacity:followerOpacity
    }));
    const open=between(p,.54,.74),expose=between(fork,.48,.8);
    return [
      ...outer.map(m=>place(m,mix(input[0]!.x,m.x,peel)+follow,m.y,peel)),
      ...leader,place(end,end.x+follow,end.y,peel),...follower,
      place(join,join.x+(1-open)*join.sx*.39,join.y,open),
      // The exponent is attached to this closing delimiter throughout.
      place(power,power.x+(leader.at(-1)!.x-left.at(-1)!.x),power.y,expose)
    ];
  }
  function expand(p:number){
    const peel=1-between(p,0,.19),open=between(p,.17,.64);
    const marks=[join,power];
    for(const {before,after} of uses){
      const head=before[0]!,hinge=before[3]!.x;
      marks.push(place(head,mix(before[1]!.x,head.x,peel),0,peel));
      for(const [a,b] of [[1,0],[2,1],[3,4]] as const){
        const from=before[a]!,to=after[b]!;
        marks.push(place(open===0?from:to,mix(from.x,to.x,open),mix(from.y,to.y,open)));
      }
      // Wait for a readable reservation. A tiny plus one at the baseline
      // looks like a subscript when a reader pauses to inspect the change.
      for(const m of after.slice(2,4))marks.push({...place(m,mix(hinge,m.x,open),m.y,open),
        opacity:between(open,.66,.91)});
    }
    return marks;
  }

  function prepareSums(p:number){
    const peel=1-between(p,0,.19),open=between(p,.145,.64),slide=between(p,.185,.665);
    const receive=between(p,receiveBoth.from,receiveBoth.to);
    const marks=[join];
    for(const [i,{before,after}] of uses.entries()){
      const [head,first,x,last]=before;
      // Recenter the argument as g withdraws. The opening delimiter leads
      // x into the new space and the power always rides its own closer.
      const center=(head!.x-first!.x)*.5*between(p,.065,.32);
      // Keep the call inspectable until its g disappears. Geometry can
      // move before the delimiters take on their grouping role.
      const keep=(from:Pose,to:Pose,t:number)=>
        place(peel>0?from:to,mix(from.x+center,to.x,t),mix(from.y,to.y,t));
      const leftEdge=keep(first!,after[0]!,open);
      const rightEdge=keep(last!,after[4]!,open);
      marks.push(place(head!,leftEdge.x+(head!.x-first!.x)*peel,head!.y,peel),
        leftEdge,keep(x!,after[1]!,slide),rightEdge);
      if(i===0)marks.push(place(power,power.x+(rightEdge.x-last!.x),power.y));
      // Receive both additions as readable pairs only after each x has
      // cleared the reservation. The two uses share one arrival.
      for(const m of after.slice(2,4)){
        const k=mix(.92,1,receive);
        marks.push({...place(m,rightEdge.x+(m.x-after[4]!.x)*k,m.y,k),opacity:receive});
      }
    }
    return marks;
  }
  return {...plan,balance,excursion,sample(p:number,continuous=false){
    if(!(p>=0&&p<=1))throw new LayoutGap("passage","Choose a position in this proof.");
    if(p===0||p===.5||p===1)return endpoints[p*2]!;
    if(p<.5)return duplicate(p*2,continuous);
    return continuous?prepareSums(p*2-1):expand(p*2-1);
  }};
}
