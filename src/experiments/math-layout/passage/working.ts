import {sampleKpLessonCanonicalDistributionMotion as fan} from "../../../animation/distribution-motion-profile.ts";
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
function place(m:Pose,x:number,y:number,k=1):Pose{
  return {...m,x,y,sx:m.sx*k,sy:m.sy*k,opacity:k?1:0};
}

// This handoff is specific to the two bound uses in f after g. In particular
// the two parentheses around x survive as grouping marks, while their role
// changes. Matching by character across the whole equation would swap uses.
export function workingPlan():Plan{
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

  function duplicate(p:number){
    const {leaderProgress:lead,followerProgress:fork,followerOpacity}=fan(p);
    const peel=1-between(p,.035,.29);
    const shift=between(lead,.2,.83);
    const leader=input.map((m,i)=>place(m,mix(m.x,left[i]!.x,shift),m.y));
    // Lift clear before crossing the exponent. The shared follower clock
    // still determines the departure, reunion and final hold.
    const across=between(fork,.18,.73);
    const lift=between(fork,0,.23)*(1-between(fork,.69,1));
    const follower=right.map((m,i)=>({
      ...m,x:mix(leader[i]!.x,m.x,across),y:m.y-lift*(height+.55),opacity:followerOpacity
    }));
    const open=between(p,.54,.74),expose=between(fork,.48,.8);
    return [
      ...outer.map(m=>place(m,mix(input[0]!.x,m.x,peel),m.y,peel)),
      ...leader,place(end,end.x,end.y,peel),...follower,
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
  return {...plan,sample(p){
    if(!(p>=0&&p<=1))throw new LayoutGap("passage","Choose a position in this proof.");
    if(p===0||p===.5||p===1)return endpoints[p*2]!;
    return p<.5?duplicate(p*2):expand(p*2-1);
  }};
}
