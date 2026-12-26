import {compileExpression,differentiate} from "../../../math/expression.ts";
import {projectGraphPoint} from "../../../rendering/graph-2d-scene.ts";
import type {Graph2DObject} from "../../../semantic/graph.ts";
import {LayoutGap} from "../layout-values.ts";
import {quadratic} from "../parabola/source.ts";
import {compileKpCrossViewAttentionPlan} from "../../../tutorial/cross-view-attention.ts";
import type {KpCrossViewCorrespondenceMap} from "../../../tutorial/cross-view-correspondence.ts";

export const views=["graph","equation","table","derivative"] as const;
export type View=typeof views[number];
export const quantities=["height","slope"] as const;
export type Quantity=typeof quantities[number];
export const minimum=-2,maximum=3;
const f=compileExpression(quadratic);
const df=compileExpression(differentiate(quadratic,"x"));
export function sample(x:number){
  if(!(x>=minimum&&x<=maximum))throw new LayoutGap("focus.input","Select an input between −2 and 3.");
  return {x,height:Number(f({x}).toFixed(5)),slope:df({x})};
}
export const snap=(x:number)=>Math.min(maximum,Math.max(minimum,Math.round(x*10)/10));
export const number=(n:number)=>String(n).replace("-","−");

export type Selection={x:number;view:View;beside:boolean};
export function read(url:URL):Selection{
  const value=url.searchParams.get("x");
  const requested=views.find(v=>"#"+v===url.hash)??"graph";
  const x=value?.trim()&&Number.isFinite(Number(value))?snap(Number(value)):2;
  const beside=url.searchParams.get("beside")==="1";
  const view=beside&&requested==="graph"?"derivative":requested;
  return {x,view,beside};
}

export function scene(selection:Selection,peek?:View){
  const {x}=selection;
  const view=peek??selection.view;
  const beside=selection.beside&&view!=="graph";
  const retreat=!beside&&(view==="equation"||view==="table");
  return {view,beside,retreat,values:sample(x)};
}

const surfaces=["reading","plot","rule","rows"];
export const links:KpCrossViewCorrespondenceMap={
  id:"height-slope",
  members:quantities.flatMap(role=>surfaces.map(viewId=>({
    id:viewId+"."+role,viewId,selectorId:viewId+"."+role,role
  }))),
  identities:quantities.map(id=>({id,meaning:id==="height"?"Function value":"Slope of the tangent",
    memberIds:surfaces.map(view=>view+"."+id)})),
  correspondences:quantities.flatMap(role=>surfaces.slice(1).map(view=>({
    id:role+"."+view,sourceMemberId:"reading."+role,targetMemberId:view+"."+role,
    kind:"representation-to-representation" as const,reversible:true,summary:"Follow the "+role
  })))
};
export const attention=compileKpCrossViewAttentionPlan({id:links.id,map:links,
  correspondenceIds:links.correspondences.map(link=>link.id)});

const round=(x:number)=>Number(x.toFixed(3));
export function plot(width:number,height:number){
  if(!(width>0&&height>0&&Number.isFinite(width)&&Number.isFinite(height)))throw new LayoutGap("focus.plot","Measure the available drawing area.");
  const pitch=Math.min(width/7.8,height/8);
  const half=width/(2*pitch),above=height/(2*pitch)+1.45;
  const frame:Graph2DObject={id:"height-slope",type:"graph-2d",label:"Height and slope",
    xAxisId:"input",yAxisId:"reading",xDomain:[-half,half],yDomain:[above-height/pitch,above],width,height};
  const point=(x:number,y:number)=>{
    const p=projectGraphPoint(frame,{x,y});
    return {x:round(p.x),y:round(p.y)};
  };
  const o=point(0,0);
  const xy=(x:number,y:number)=>{const p=point(x,y);return p.x+" "+p.y;};
  // A quadratic has an exact Bezier representation. Use the two corners
  // outside the aperture so the joins remain invisible at any aspect ratio.
  const d=Math.min(half,Math.sqrt(2*above)+.1);
  const curve=`M${xy(-d,f({x:-d}))}Q${xy(0,-f({x:d}))} ${xy(d,f({x:d}))}`;
  const derivative=`M${xy(-half,df({x:-half}))}L${xy(half,df({x:half}))}`;
  const labels:{x:number;y:number;text:string}[]=[];
  let grid="",ticks="";
  const font=width<440?15:16;
  const name=point(-2.72,f({x:-2.72}));
  const rateName=point(-2.25,df({x:-2.25}));
  for(let i=Math.ceil(-half);i<half;i++){
    if(!i)continue;
    const {x}=point(i,0);
    grid+=`M${x} 0V${height}`;
    if(x<13||x>width-17)continue;
    ticks+=`M${x} ${o.y-4}v8`;
    if(pitch>=36||i%2===0)labels.push({x,y:o.y+font+8,text:String(i)});
  }
  for(let i=Math.ceil(frame.yDomain[0]);i<above;i++){
    if(!i)continue;
    const {y}=point(0,i);
    grid+=`M0 ${y}H${width}`;
    if(y<17||y>height-11)continue;
    ticks+=`M${o.x-4} ${y}h8`;
    labels.push({x:o.x-18,y:y+font*.35,text:String(i)});
  }
  labels.push({x:o.x-18,y:o.y+font+8,text:"0"});
  const axes=`M0 ${o.y}H${width-3}M${o.x} ${height}V3${ticks}`;
  const arrows=`M${width} ${o.y}l-10 -3.8v7.6ZM${o.x} 0l-3.8 10h7.6Z`;
  return {point,o,width,height,pitch,curve,derivative,name,rateName,labels,grid,axes,arrows,font};
}
