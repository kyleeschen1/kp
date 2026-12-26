import {projectGraphPoint} from "../../../rendering/graph-2d-scene.ts";
import type {Graph2DObject} from "../../../semantic/graph.ts";
import {LayoutGap} from "../layout-values.ts";

type Interval=readonly [number,number];
type Frame=
  | {scale:"equal";domain:Interval;step:number}
  | {scale:"independent";x:Interval;y:Interval;dx:number;dy:number};
const square=(radius:number):Frame=>({scale:"equal",domain:[-radius,radius],step:1});
const graph=(x:Interval,y:Interval,dx=1,dy=1):Frame=>({scale:"independent",x,y,dx,dy});
export const treatments={axes:"Axes only",major:"Major grid",minor:"Major + minor"};
export type Treatment=keyof typeof treatments;
export const views=Object.keys(treatments).filter((key):key is Treatment=>Object.hasOwn(treatments,key));

export const studies=[
  {id:"circle",title:"Unit circle",frame:square(1.5),note:"The vector turns through the angle marked by the arc."},
  {id:"line",title:"Straight line",frame:graph([-4.4,4.4],[-2.5,4.5]),note:"A run of two units gives a rise of one."},
  {id:"parabola",title:"Parabola",frame:graph([-3.3,3.3],[-1.6,5.5]),note:"The roots lie one unit either side of the origin."},
  {id:"sine",title:"Sine wave",frame:graph([-2.25*Math.PI,2.25*Math.PI],[-1.55,1.55],Math.PI,1),note:"Successive zeros are half a period apart."},
  {id:"intersection",title:"Intersections",frame:graph([-3,3.5],[-1,6],1,2),note:"Both graphs pass through (−1, 1) and (2, 4)."},
  {id:"secant",title:"Secant to tangent",frame:graph([-2,3.5],[-1.5,10],1,2),note:"Bring the moving point toward the fixed point at (1, 1)."},
  {id:"normal",title:"Normal distribution",frame:graph([-3.6,3.6],[-.05,.47],1,.1),note:"The central band covers one standard deviation on either side."},
  {id:"market",title:"Supply and demand",frame:graph([0,10],[0,10],2,2),note:"At equilibrium, quantity and price are both five."},
  {id:"transform",title:"Linear transformation",frame:square(2.5),note:"The unit square shears and stretches along with its basis."},
  {id:"piecewise",title:"A jump",frame:graph([-3.4,3.4],[-2.5,3.5]),note:"The first rule applies left of zero. The second starts at the filled point and includes zero."}
] as const;
export type Study=typeof studies[number];
export type Id=Study["id"];
export function motion(id:Id){
  switch(id){
    case "circle":return {name:"Angle",initial:.5};
    case "secant":return {name:"Approach",initial:.25};
    case "transform":return {name:"Transform",initial:.65};
    default:return undefined;
  }
}
export const delta=(t:number)=>2*(1-t);
export function readout(id:Id,t:number){
  switch(id){
    case "circle":return Math.round(t*90)+"°";
    case "secant":return "h = "+Number(delta(t).toFixed(2));
    case "transform":return Math.round(100*t)+"%";
    default:return "";
  }
}

export const controls={
  weight:["Weight",100,60,150,5,"%"],
  prose:["Text grade",.15,0,1,.05,"px"],
  math:["Math grade",.1,0,1,.05,"px"],
  pen:["Pen width",1,.5,2,.05,"px"],
  axes:["Axis contrast",38,10,85,1,"%"],
  curve:["Curve contrast",94,40,100,1,"%"],
  major:["Major grid",14,2,45,1,"%"],
  minor:["Minor grid",6,1,25,1,"%"],
  interval:["Major spacing",0,-1,1,1,"×"],
  divisions:["Subdivisions",2,2,5,1,""],
  point:["Point radius",3.5,2,6,.25,"px"],
  arrow:["Arrow length",10,6,16,.5,"px"],
  spread:["Arrow width",7,4,13,.5,"px"],
  label:["Labels",17,14,20,.5,"px"],
  padding:["Plot inset",14,4,32,1,"px"]
} as const;
export type Key=keyof typeof controls;
export const keys=Object.keys(controls).filter((k):k is Key=>Object.hasOwn(controls,k));
export type Settings=Record<Key,number>;
export function settings(params:URLSearchParams,defaults?:Settings):Settings{
  function read(k:Key){
    const [,base,min,max,step]=controls[k],raw=params.get(k),x=Number(raw);
    return raw?.trim()&&Number.isFinite(x)&&x>=min&&x<=max?
      Number((min+Math.round((x-min)/step)*step).toFixed(3)):(defaults?.[k]??base);
  }
  return {weight:read("weight"),prose:read("prose"),math:read("math"),pen:read("pen"),axes:read("axes"),curve:read("curve"),major:read("major"),minor:read("minor"),
    interval:read("interval"),divisions:read("divisions"),point:read("point"),arrow:read("arrow"),
    spread:read("spread"),label:read("label"),padding:read("padding")};
}
export function unit(k:Key,n:number){
  return (k==="interval"?2**n:n)+controls[k][5];
}

// Give a square one domain and one span. A container can change its size,
// but never the mathematical aspect of a circle or a basis transformation.
export function frame(s:Study,width:number,c:Settings){
  if(!Number.isFinite(width)||width<150)throw new LayoutGap(s.id,"Reserve at least 150 pixels for the axes and labels.");
  const f=s.frame,equal=f.scale==="equal";
  const left=c.padding+c.label*(s.id==="normal"?1.7:1.15);
  const w=width-left-c.padding-.6*c.label;
  const h=equal?w:Math.round(w*.69);
  const top=c.padding+.52*c.label;
  const height=top+h+c.padding+1.5*c.label;
  const graph:Graph2DObject={type:"graph-2d",id:s.id,label:s.title,xAxisId:"x",yAxisId:"y",
    width:w,height:h,xDomain:equal?f.domain:f.x,yDomain:equal?f.domain:f.y};
  const point=(x:number,y:number)=>{
    const p=projectGraphPoint(graph,{x,y});
    return {x:p.x+left,y:p.y+top};
  };
  return {width,height,graph,left,top,right:left+w,bottom:top+h,point,
    dx:(equal?f.step:f.dx)*2**c.interval,dy:(equal?f.step:f.dy)*2**c.interval};
}
export type Plane=ReturnType<typeof frame>;
