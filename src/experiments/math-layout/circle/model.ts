import {splitMs,distributionMs} from "../lesson-time.ts";
import {turn} from "../rotation/model.ts";
import {LayoutGap} from "../layout-values.ts";

export const plates=["shadows","measure","wave","powers"] as const;
export type Plate=typeof plates[number];
export const initial=137;
export const radian=180/Math.PI;

export function readAngle(text:string|null){
  const n=Number(text);
  return text?.trim()&&Number.isFinite(n)&&n>=0&&n<=360?n:initial;
}
export function plateFor(hash:string):Plate{
  return plates.find(id=>hash==="#"+id)??"shadows";
}
export function angle(degrees:number){
  if(!Number.isFinite(degrees)||degrees<0||degrees>360)throw new LayoutGap("angle","Choose an angle from zero to one turn.");
  // The rotation example owns the first quadrant. Carry its unit vector
  // around the other three by exact quarter turns, retaining 360° for traces.
  const quadrant=Math.floor(degrees/90);
  let {x,y}=turn(degrees%90).point;
  for(let i=0;i<quadrant;i++)[x,y]=[-y,x];
  return {degrees,radians:degrees/radian,x:x||0,y:y||0};
}
export type Angle=ReturnType<typeof angle>;
export function mirror(d:number){
  return d<=180?180-d:540-d;
}
export function powers(a:Angle,count=90){
  let x=1,y=0;
  const points=[{x,y}];
  for(let n=1;n<=count;n++){
    [x,y]=[x*a.x-y*a.y,x*a.y+y*a.x];
    points.push({x,y});
    if(Math.hypot(x-1,y)<1e-10)return {points,period:n};
  }
  return {points,period:null};
}
// Changing the angle by a degree moves the 90th power by 90 degrees.
// Unthread the old path first so a large turn never whips the entire
// construction around. Then follow successive powers in order.
export function weave(from:number,to:number,t:number){
  const phase=splitMs/(distributionMs*2);
  const count=(d:number)=>powers(angle(d)).points.length-1;
  if(t<phase)return {degrees:from,steps:1+(count(from)-1)*(1-t/phase)};
  if(t<2*phase){
    const u=(t-phase)/phase;
    return {degrees:from+(to-from)*u*u*(3-2*u),steps:1};
  }
  return {degrees:to,steps:1+(count(to)-1)*(t-2*phase)/(1-2*phase)};
}
// When a length t has wound onto the rim, 1−t remains tangent to it.
export function looseEnd(a:Angle){
  const remaining=Math.max(0,1-a.radians);
  return {x:a.x-remaining*a.y,y:a.y+remaining*a.x};
}
export function heading(x:number,y:number){
  return (Math.atan2(-y,x)*radian+360)%360;
}
export function decimal(value:number,digits=3){
  const v=Number(value.toFixed(digits));
  return v.toFixed(digits).replace("-","−");
}
export function degreesText(n:number){
  return Number(n.toFixed(2))+"°";
}
export const wave={x:242,length:740,radius:145};
export const narrowWave={x:212,length:368,radius:145};
export function fromPointer(plate:Plate,x:number,y:number,chart=wave){
  if(plate==="wave"&&x>=chart.x)return 360*Math.min(1,(x-chart.x)/chart.length);
  return Math.hypot(x,y)<8?undefined:heading(x,y);
}
