import {turn} from "../rotation/model.ts";
import {smooth} from "../passage/corridor.ts";
import {LayoutGap} from "../layout-values.ts";
import {compileKpCrossViewAttentionPlan} from "../../../tutorial/cross-view-attention.ts";
import type {KpCrossViewCorrespondenceMap} from "../../../tutorial/cross-view-correspondence.ts";

export const steps=["vector","components","rotate","compare","matrix"] as const;
export type Step=typeof steps[number];
export const vector={x:2,y:1} as const;
export const unit=48;
export const targets=["first","second","one","two"] as const;
export type Target=typeof targets[number];
const meaning={
  first:"First coordinate and first displacement",
  second:"Second coordinate and second displacement",
  one:"First matrix column and first unit direction",
  two:"Second matrix column and second unit direction"
};
export const links:KpCrossViewCorrespondenceMap={
  id:"basis",
  members:targets.flatMap(role=>["notation","plot"].map(viewId=>({
    id:viewId+"."+role,viewId,role,selectorId:viewId+"."+role
  }))),
  identities:targets.map(id=>({id,meaning:meaning[id],memberIds:["notation."+id,"plot."+id]})),
  correspondences:targets.map(id=>({id,sourceMemberId:"notation."+id,targetMemberId:"plot."+id,
    kind:"representation-to-representation",reversible:true,summary:meaning[id]}))
};
export const attention=compileKpCrossViewAttentionPlan({id:"basis",map:links,correspondenceIds:targets});

export function basis(degrees:number){
  const {point:{x:c,y:s}}=turn(degrees);
  // Columns are the images of the standard basis. Orthonormality lets us
  // read the inverse by taking a dot product with each column.
  const one={x:c,y:s},two={x:-s,y:c};
  const dot=(p:typeof one)=>p.x*vector.x+p.y*vector.y;
  return {degrees,one,two,first:dot(one),second:dot(two)};
}

// Orthographic projection about the vector itself. Only the perpendicular
// direction contracts. Both the origin and the tip are fixed in screen space.
export function hinge(retreat:number){
  const x=vector.x,y=-vector.y;
  const k=(1-Math.cos(retreat*Math.PI/4))/(x*x+y*y);
  return [1-k*y*y,k*x*y,k*x*y,1-k*x*x,0,0] as const;
}
export function pose(step:Step,progress:number){
  if(!(progress>=0&&progress<=1))throw new LayoutGap("basis","Seek within the current passage.");
  const degrees=step==="rotate"?90*progress:step==="compare"||step==="matrix"?90:0;
  const reveal=step==="components"?progress:step==="vector"?0:1;
  const cue:Target|undefined=step==="components"&&progress<.9?(progress<.48?"first":"second"):undefined;
  return {step,frame:basis(degrees),cue,first:smooth(reveal/.48),second:smooth((reveal-.48)/.42)};
}

export function locate(y:number,stops:readonly number[],travel:number){
  const i=stops.reduce((best,s,j)=>y>=s-.6?j:best,0);
  const step=steps[i]!;
  if(step!=="rotate"&&step!=="components")return {step,progress:0};
  const duration=step==="components"?travel*.55:travel;
  const delta=y-stops[i]!;
  // A browser can only land within half a scroll pixel of a measured stop.
  const progress=!duration||delta>=duration-.6?1:delta<=.6?0:delta/duration;
  return {step,progress};
}
