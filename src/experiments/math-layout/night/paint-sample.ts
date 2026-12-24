import {LayoutGap} from "../layout-values.ts";
import type {slotPlan} from "../slot-motion.ts";
import {sampleSlot} from "../slot-sample.ts";

type Plan=ReturnType<typeof slotPlan>;
export const roles=["factor","copy"] as const;
export type Role=typeof roles[number];
export const name=(role:Role)=>role==="factor"?"First a":"Second a";
export const cameras={
  front:{title:"Front",azimuthDegrees:90,elevationDegrees:0},
  turn:{title:"Turn",azimuthDegrees:44,elevationDegrees:26},
  edge:{title:"Edge on",azimuthDegrees:0,elevationDegrees:0}
};
export type View=keyof typeof cameras;
export function sampler(plan:Plan){
  const first=plan.tracks.find(t=>t.role==="factor");
  const rule=plan.tracks.find(t=>t.m.kind==="rule");
  if(!first||first.m.kind!=="glyph"||first.m.char!=="a"||rule?.m.kind!=="rule")
    throw new LayoutGap("sample","Expected the prepared factor and its fraction rule.");
  // In case 01 the next mark on the source baseline is the open
  // parenthesis. Its origin is the end of the advance of the source a.
  const next=plan.tracks.find(t=>t.role==="grouping"&&t.m.x>first.m.x&&t.m.y===first.m.y);
  if(!next||next.m.kind!=="glyph"||next.m.char!=="(")
    throw new LayoutGap(first.m.id,"The prepared factor needs its opening fence.");
  const width=next.m.x-first.m.x,height=plan.copy.height;
  const branches=roles.map(role=>{
    const i=plan.tracks.findIndex(t=>t.role===role);
    const track=plan.tracks[i];
    if(!track?.m.occurrence||!track.end?.occurrence||track.m.occurrence!==first.m.occurrence)
      throw new LayoutGap(role,"Missing prepared branch.");
    return {i,role,id:track.m.id,source:track.m.occurrence,target:track.end.occurrence};
  });
  const index=plan.tracks.indexOf(rule),barWidth=rule.m.width;
  return (p:number)=>{
    if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("sample","Use a position between zero and one.");
    const poses=sampleSlot(plan,p);
    const split=poses[branches[1]!.i]!.opacity>0;
    const anchors=branches.map(branch=>{
      const pose=poses[branch.i]!;
      return {...branch,x:pose.x+width/2,y:pose.y-height/2,opacity:pose.opacity,
        occurrence:split?branch.target:branch.source};
    });
    const line=poses[index]!;
    return {poses,anchors,split,rule:{x:line.x,y:line.y,width:line.stretch*barWidth},
      width:plan.box.width,rise:plan.box.rise,depth:plan.box.depth};
  };
}
export type Sample=ReturnType<ReturnType<typeof sampler>>;
export type Pick=(role:Role)=>void;
