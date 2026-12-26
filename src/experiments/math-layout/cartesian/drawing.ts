import {turn} from "../rotation/model.ts";
import {LayoutGap} from "../layout-values.ts";
import {delta,type Study,type Plane,type Settings,type Treatment} from "./studies.ts";

type XY={x:number;y:number};
const n=(v:number)=>Number(v.toFixed(3));
const xy=(p:XY)=>n(p.x)+" "+n(p.y);
const line=(a:XY,b:XY)=>"M"+xy(a)+"L"+xy(b);
function circle(p:XY,r:number){
  const d=n(2*r);
  return "M"+n(p.x-r)+" "+n(p.y)+"a"+n(r)+" "+n(r)+" 0 1 0 "+d+" 0a"+n(r)+" "+n(r)+" 0 1 0 "+(-d)+" 0Z";
}
function vector(a:XY,b:XY,c:Settings){
  const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
  if(!length)throw new LayoutGap("vector","Supply a nonzero direction.");
  const back={x:b.x-c.arrow*dx/length,y:b.y-c.arrow*dy/length};
  const wing=(k:number)=>({x:back.x+k*dy/length,y:back.y-k*dx/length});
  return line(a,b)+line(wing(c.spread/2),b)+"L"+xy(wing(-c.spread/2));
}
export type Mark={role:string;d:string};
export const path=({role,d}:Mark)=>`<path class="${role}" d="${d}"/>`;
type Label=XY&{side:"x"|"y"|"tag";value:string};
export function axes(s:Study,g:Plane,c:Settings,mode:Treatment){
  const {xDomain:[a,b],yDomain:[lo,hi]}=g.graph;
  const p=g.point;
  const labels:Label[]=[];
  let major="",minor="",ticks="";
  const scale=(horizontal:boolean,from:number,to:number,step:number)=>{
    const px=horizontal?g.graph.width:g.graph.height;
    const pitch=px*step/(to-from);
    // Label density belongs to the text, independent of grid subdivision.
    const stride=Math.max(1,Math.ceil(c.label*(horizontal?(s.id==="sine"?2.3:1.85):1.35)/pitch));
    const subdivisions=pitch/c.divisions>=5?c.divisions:1;
    const first=Math.ceil(from/step*subdivisions-1e-8),last=Math.floor(to/step*subdivisions+1e-8);
    for(let i=first;i<=last;i++){
      const v=i*step/subdivisions;
      const q=horizontal?p(v,0):p(0,v);
      const d=horizontal?line(p(v,lo),p(v,hi)):line(p(a,v),p(b,v));
      if(i%subdivisions){
        if(mode==="minor")minor+=d;
        continue;
      }
      if(i!==0){
        if(mode!=="axes")major+=d;
        ticks+=horizontal?"M"+n(q.x)+" "+n(q.y-3)+"v6":"M"+n(q.x-3)+" "+n(q.y)+"h6";
      }
      if(i%(subdivisions*stride)||(!horizontal&&!i))continue;
      let value=String(n(v)).replace("-","−").replace(/^([−]?)0\./,"$1.");
      if(horizontal&&s.id==="sine"&&i){
        const k=n(v/Math.PI);
        if(!Number.isInteger(k))continue;
        value=(k<0?"−":"")+(Math.abs(k)===1?"":Math.abs(k))+"π";
      }
      labels.push(horizontal?{x:q.x,y:g.bottom+c.label*.99,side:"x",value}:
        {x:g.left-c.label*.42,y:q.y,side:"y",value});
    }
  };
  scale(true,a,b,g.dx);
  scale(false,lo,hi,g.dy);
  const axes=line(p(a,0),p(b,0))+line(p(0,lo),p(0,hi));
  if(s.id==="circle")labels.push({...p(.42,0),y:p(0,0).y+c.label,side:"tag",value:"θ"});
  if(s.id==="market"){
    labels.push({...p(9,9),side:"tag",value:"S"},{...p(9,1),side:"tag",value:"D"});
  }
  return {labels,marks:[{role:"minor",d:minor},{role:"major",d:major},{role:"axes",d:axes+ticks}]};
}

export const deformation=(x:number,y:number,t:number):XY=>({x:x+.8*t*y,y:y*(1+.5*t)});
export const density=(x:number)=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);

export function marks(s:Study,g:Plane,c:Settings,t:number):Mark[]{
  if(!(t>=0&&t<=1))throw new LayoutGap(s.id,"Choose a position from zero to one.");
  const p=g.point,o=p(0,0),[a,b]=g.graph.xDomain;
  const ink:Mark[]=[];
  function put(role:string,d:string){ink.push({role,d});}
  const dot=(x:number,y:number,role="amber")=>put("point "+role,circle(p(x,y),c.point));
  const segment=(x:number,y:number,u:number,v:number)=>line(p(x,y),p(u,v));
  const rule=(m:number,k:number)=>segment(a,m*a+k,b,m*b+k);
  const parabola=(k:number)=>"M"+xy(p(a,a*a+k))+"Q"+xy(p((a+b)/2,a*b+k))+" "+xy(p(b,b*b+k));
  const sample=(fn:(x:number)=>number,l=a,r=b)=>{
    const steps=Math.ceil(g.graph.width/2);
    return Array.from({length:steps+1},(_,i)=>{
      const x=l+(r-l)*i/steps;
      return (i?"L":"M")+xy(p(x,fn(x)));
    }).join("");
  };
  switch(s.id){
    case "circle":{
      const {point:{x,y}}=turn(90*t);
      const radius=p(1,0).x-o.x,r=.4*radius;
      put("curve",circle(o,radius));
      put("blue",vector(o,p(x,y),c));
      put("amber","M"+xy(p(.4,0))+"A"+n(r)+" "+n(r)+" 0 0 0 "+xy(p(.4*x,.4*y)));
      break;
    }
    case "line":
      put("guide",segment(0,1,2,1)+segment(2,1,2,2));
      put("curve",rule(.5,1));dot(0,1);dot(2,2);break;
    case "parabola":
      put("curve",parabola(-1));dot(-1,0);dot(1,0);break;
    case "sine":
      put("curve",sample(Math.sin));dot(Math.PI/2,1);dot(3*Math.PI/2,-1);break;
    case "intersection":
      put("curve",parabola(0));put("blue",rule(1,2));dot(-1,1);dot(2,4);break;
    case "secant":{
      // (f(1+h)-f(1))/h = 2+h extends continuously to the tangent.
      const h=delta(t),x=1+h;
      put("curve",parabola(0));put("blue",rule(2+h,-1-h));
      dot(x,x*x,"blue");dot(1,1);break;
    }
    case "normal":
      put("wash",sample(density,-1,1)+"L"+xy(p(1,0))+"L"+xy(p(-1,0))+"Z");
      put("guide",segment(-1,0,-1,density(-1))+segment(1,0,1,density(1)));
      put("curve",sample(density));break;
    case "market":
      put("guide",segment(0,5,5,5)+segment(5,5,5,0));
      put("blue",rule(.6,2));put("curve",rule(-.6,8));dot(5,5);break;
    case "transform":{
      const q=(x:number,y:number)=>{const v=deformation(x,y,t);return p(v.x,v.y);};
      let grid="";
      for(let i=-4;i<=4;i++)grid+=line(q(i,-4),q(i,4))+line(q(-5,i),q(5,i));
      put("transformed",grid);
      put("wash",line(o,q(1,0))+"L"+xy(q(1,1))+"L"+xy(q(0,1))+"Z");
      put("curve",line(q(1,0),q(1,1))+line(q(1,1),q(0,1)));
      put("blue",vector(o,q(1,0),c));put("amber",vector(o,q(0,1),c));break;
    }
    case "piecewise":
      put("curve",segment(a,a+1,0,1));put("blue",segment(0,-1,b,.5*b-1));
      dot(0,1,"open");dot(0,-1,"blue");break;
  }
  return ink;
}
