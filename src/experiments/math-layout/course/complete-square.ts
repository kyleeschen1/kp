import { LayoutGap } from "../layout-values.ts";
import type { Notation } from "../cases.ts";
import { distributionMs,splitMs } from "../lesson-time.ts";
import { part,row,type Proof } from "./proof-tracks.ts";

type Poly=readonly [quadratic:number,linear:number,constant:number];
type Term={notation:Notation;coefficients:Poly};
function sum(...items:Term[]):Term{
  let a=0,b=0,c=0;
  for(const {coefficients:[i,j,k]} of items){a+=i;b+=j;c+=k;}
  return {notation:row(...items.map(t=>t.notation)),coefficients:[a,b,c]};
}
function literal(id:string,value:number,plus=false):Term{
  return {notation:part(id,(plus&&value>=0?"+":"")+value),coefficients:[0,0,value]};
}
function squared(shift:number):Term{
  const x=part("x","x");
  const base=shift?row(part("open","("),x,part("translation","+"+shift),part("close",")")):x;
  return {notation:{base,sup:part("power","2")},coefficients:[1,2*shift,shift*shift]};
}
const b=6,c=5,h=b/2,lift=h*h,offset=c-lift;
const linear:Term={notation:part("linear","+"+b+"x"),coefficients:[0,b,0]};
const basic=sum(squared(0),linear);
const constant=literal("initial",c,true),add=literal("supplement",lift,true);
const expanded=sum(basic,add),square=squared(h),depth=literal("offset",offset);
const zero=literal("zero",0);
function stage(name:string,left:Term,right:Term,reading:string,explain:string){
  const residual=left.coefficients.map((v,i)=>v-right.coefficients[i]!);
  if(residual.some((v,i)=>v!==[1,b,c][i]))throw new LayoutGap(name,"Keep the same difference between the two sides.");
  return {name,notation:row(left.notation,part("equals","="),right.notation),reading,explain,
    left:left.coefficients,right:right.coefficients};
}

export const stages=[
  stage("Start",sum(basic,constant),zero,"x squared plus 6x plus 5 equals zero.",
    "In (x + h)² the middle term is 2hx. For a middle term of 6x, h must be 3. Its square will supply a 9."),
  stage("Insert",sum(expanded,literal("remove",-lift),constant),zero,"Insert 9 minus 9.",
    "Add and subtract 3². The first 9 completes a square. The other 9 keeps the value of the polynomial unchanged."),
  stage("Combine",sum(expanded,depth),zero,"Combine minus 9 and plus 5 to get minus 4.",
    "Keep the first three terms together. What is left over is −9 + 5 = −4. This will be the height of the vertex."),
  stage("Square",sum(square,depth),zero,"The square of x plus 3, minus 4, equals zero.",
    "The square vanishes when x = −3. That gives the lowest point, (−3, −4). The plus sign inside the square puts the vertex to the left of zero."),
  stage("Balance",sum(square,depth,literal("left",4,true)),sum(zero,literal("right",4,true)),
    "Add four to both sides.",
    "Add the same 4 on the left and on the right. The difference, left minus right, stays exactly the same at every x."),
  stage("Roots",square,literal("result",4),"The square of x plus 3 equals 4.",
    "The distance from −3 is 2. Moving left gives −5 and moving right gives −1. Both make the original difference zero.")
];
export const squareProof:Proof={
  id:"complete.square",steps:stages,attention:[],
  moves:[
    {ms:splitMs,split:{supplement:"linear",remove:"linear"}},
    {ms:splitMs,collect:{remove:"offset",initial:"offset"},split:{offset:"remove"}},
    {ms:distributionMs,collect:{linear:"translation",supplement:"translation"},
      split:{open:"x",translation:"linear",close:"supplement"}},
    {ms:splitMs,split:{left:"offset",right:"zero"}},
    {ms:splitMs,collect:{left:"equals",offset:"equals",right:"result",zero:"result"},split:{result:"right"}}
  ]
};

export const landmarks=[
  {id:"vertex",name:"Vertex",x:-h,terms:["linear","supplement","translation","offset","right","result"],
    message:"The shift 3 puts the vertex at x = −3. At that x the squared term contributes zero."},
  {id:"left",name:"Left root",x:-h-Math.sqrt(-offset),terms:["x","power","translation","result"],
    message:"This solution has x + 3 = −2. Squaring removes the sign."},
  {id:"right",name:"Right root",x:-h+Math.sqrt(-offset),terms:["x","power","translation","result"],
    message:"This solution has x + 3 = 2. The same square also has a negative input."},
  {id:"intercept",name:"Intercept",x:0,terms:["initial","supplement","remove","offset","translation","result"],
    message:"At zero the linear and quadratic terms of the original polynomial vanish. Its constant is the height here."}
] as const;
export const valueAt=([a,b,c]:Poly,x:number)=>(a*x+b)*x+c;
export function readingAt(progress:number,id:string){
  const point=landmarks.find(p=>p.id===id);
  if(!point||!(progress>=0&&progress<=1))throw new LayoutGap("square","Choose a point on this curve and a time in the calculation.");
  const index=Math.round(progress*(stages.length-1)),s=stages[index]!;
  const left=valueAt(s.left,point.x),right=valueAt(s.right,point.x);
  const distance=Math.max(0,Math.min(1,progress*5-4));
  return {point,index,name:s.name,left,right,height:left-right,
    radius:Math.sqrt(-offset)*distance*distance*(3-2*distance)};
}
