import {looseEnd,powers,wave,type Angle,type Plate} from "./model.ts";

export const n=(v:number)=>Number(v.toFixed(3));
export const xy=(x:number,y:number)=>n(x)+" "+n(y);
export const polar=(r:number,t:number)=>xy(r*Math.cos(t),-r*Math.sin(t));
export function ticks(r:number,length:number,count:number,skip=1){
  return Array.from({length:count},(_,i)=>{
    const t=i*2*Math.PI/count;
    return "M"+polar(r,t)+"L"+polar(r+length*(i%skip===0?1:.36),t);
  }).join("");
}
function arc(r:number,t:number){
  if(t<=0)return "";
  if(t>=Math.PI*2)return `M${r} 0A${r} ${r} 0 0 0 -${r} 0A${r} ${r} 0 0 0 ${r} 0`;
  return `M${r} 0A${r} ${r} 0 ${Number(t>Math.PI)} 0 ${polar(r,t)}`;
}
function dot(x:number,y:number,r:number){
  return `M${xy(x-r,y)}a${r} ${r} 0 1 0 ${r*2} 0a${r} ${r} 0 1 0 -${r*2} 0Z`;
}
function ray(r:number,a:Angle){return "M0 0L"+xy(r*a.x,-r*a.y);}
export function sine(t:number,chart=wave){
  const steps=Math.ceil(t*60);
  let path="M"+chart.x+" 0";
  for(let i=1;i<=steps;i++){
    const u=i*t/steps;
    path+="L"+xy(chart.x+u*chart.length/(Math.PI*2),-chart.radius*Math.sin(u));
  }
  return path;
}
export type Illustration=Record<string,string>;
export function strokes(id:Plate,a:Angle,wrapping=false,chart=wave,steps=90):Illustration{
  const t=a.radians;
  if(id==="shadows"){
    const r=207,x=n(r*a.x),y=n(-r*a.y);
    return {
      cast:`M0 ${y}H${x}V249H0ZM${x} 0V${y}H249V0Z`,
      wash:`M0 0H${x}V${y}Z`,
      guides:`M${x} 249V${y}H249`,
      baseline:`M0 249H${x}M249 0V${y}`,
      caps:dot(x,249,4)+dot(249,y,4),
      arc:arc(59,t),radius:ray(r,a),point:dot(x,y,10)
    };
  }
  if(id==="measure"){
    const r=192,x=r*a.x,y=-r*a.y;
    const tip=looseEnd(a);
    const loose=wrapping&&t<1;
    return {radius:ray(r,a),arc:arc(r,t),sweep:arc(r-17,t),
      tangent:loose?"M"+xy(x,y)+"L"+xy(r*tip.x,-r*tip.y):"",
      tip:loose?dot(r*tip.x,-r*tip.y,5):"",point:dot(x,y,7)};
  }
  if(id==="wave"){
    const {radius:r,length}=chart;
    const x=r*a.x,y=-r*a.y,head=chart.x+length*a.degrees/360;
    return {arc:arc(r,t),radius:ray(r,a),guide:"M"+xy(x,y)+"H"+n(head),
      height:"M"+xy(head,0)+"V"+n(y),trace:sine(t,chart),point:dot(x,y,9),head:dot(head,y,8)};
  }
  const r=209,{points}=powers(a);
  const complete=Math.floor(steps),last=points[complete],next=points[complete+1];
  const reached=points.slice(0,complete+1);
  const coords=reached.map(p=>xy(p.x*r,-p.y*r));
  if(last&&next&&steps>complete){
    const f=steps-complete;
    coords.push(xy(r*(last.x+(next.x-last.x)*f),-r*(last.y+(next.y-last.y)*f)));
  }
  return {lace:"M"+coords.join("L"),seeds:reached.map(p=>dot(p.x*r,-p.y*r,2.4)).join(""),
    first:"M"+coords[0]+"L"+coords[1],arc:arc(36,t),radius:ray(r,a),
    point:dot(r*a.x,-r*a.y,7)};
}
