import {LayoutGap} from "../layout-values.ts";
import {face,lookup,type Depth} from "../face/math-face.ts";
import {commands} from "../face/outline-commands.ts";
import {outline} from "../face/outlines.ts";

export type Model="x"|"o"|"2";
type Point={x:number;y:number};
type Cubic={a:Point;b:Point;c:Point;d:Point};
type Shape=Cubic[][];
export type Variation={weight:number;width:number;slant:number};
export const native:Variation={weight:0,width:1,slant:0};
const mix=(a:number,b:number,t:number)=>a+t*(b-a);
const point=(a:Point,b:Point,t:number)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)});
function divide({a,b,c,d}:Cubic,t:number):Cubic[]{
  const m=point(a,b,t),n=point(b,c,t),o=point(c,d,t);
  const q=point(m,n,t),r=point(n,o,t),j=point(q,r,t);
  return [{a,b:m,c:q,d:j},{a:j,b:r,c:o,d}];
}

// Registration is local to these three drawings of this extracted face.
// Split the long diagonals of x opposite their shorter segments. For 2,
// register the rounded terminal and the corner where the foot turns.
// No fitting or resampling of either endpoint is needed.
function breaks(symbol:Model,depth:Depth){
  const cuts=new Map<number,number>();
  if(symbol==="x"){
    if(depth===1)cuts.set(24,.44);
    else cuts.set(9,.58);
  }else if(symbol==="2"){
    if(depth!==0)cuts.set(11,.89);
    if(depth!==2)cuts.set(depth===1?16:17,.43);
  }
  return cuts;
}

function register(symbol:Model,depth:Depth){
  const g=lookup(symbol,symbol,depth);
  const shape:Shape=[],cuts=breaks(symbol,depth);
  let loop:Cubic[]=[],a={x:0,y:0},start=a;
  for(const [i,{op,points:p}] of commands(g.id).entries()){
    const d=op==="Z"?start:op==="H"?{x:p[0]!,y:a.y}:op==="V"?{x:a.x,y:p[0]!}:
      {x:p.at(-2)!,y:p.at(-1)!};
    if(op==="M")start=d;
    else if(op!=="Z"||a.x!==d.x||a.y!==d.y){
      const b=op==="C"?{x:p[0]!,y:p[1]!}:point(a,d,1/3);
      const c=op==="C"?{x:p[2]!,y:p[3]!}:point(a,d,2/3);
      const cut=cuts.get(i);
      loop.push(...(cut?divide({a,b,c,d},cut):[{a,b,c,d}]));
    }
    if(op==="Z"){shape.push(loop);loop=[];}
    a=d;
  }
  const count=shape.map(l=>l.length).join("/");
  if(count!==({x:"30",o:"4/6","2":"20"})[symbol])
    throw new LayoutGap(g.id,"Recheck the registered landmarks for this optical master.");
  return {shape,g,d:outline(g.id,g.id)};
}
function normal(a:Point,b:Point){
  const len=Math.hypot(b.x-a.x,b.y-a.y);
  if(!len)throw new LayoutGap("tangent","This knot needs a defined tangent.");
  return {x:(b.y-a.y)/len,y:(a.x-b.x)/len};
}
function vary(loop:Cubic[],{weight,width,slant}:Variation){
  const offsets=loop.map(({a,b},i)=>{
    const before=loop.at(i-1)!;
    // Several terminal handles coincide with the endpoint. The first
    // nonzero derivative is then given by the other handle.
    const u=normal(before.c.x===a.x&&before.c.y===a.y?before.b:before.c,a);
    const v=normal(a,b.x===a.x&&b.y===a.y?loop[i]!.c:b);
    const projection=1+u.x*v.x+u.y*v.y;
    // Bound the join at a sharp turn. Inner contours run in the
    // opposite direction, so the same normal shrinks their counters.
    const factor=1/Math.max(.7,projection);
    return {x:(u.x+v.x)*factor,y:(u.y+v.y)*factor};
  });
  // At a terminal, two adjacent normals can converge faster than the
  // distance between knots. Share their displacement before applying
  // weight so a short segment cannot fold back over its neighbor.
  for(let k=0;k<3;k++)for(const [i,{a,d}] of loop.entries()){
    const j=(i+1)%loop.length,l=offsets[i]!,r=offsets[j]!;
    const delta=8*Math.hypot(l.x-r.x,l.y-r.y);
    const bound=.4*Math.hypot(a.x-d.x,a.y-d.y);
    if(delta<=bound)continue;
    const t=(1-bound/delta)/2;
    offsets[i]=point(l,r,t);offsets[j]=point(r,l,t);
  }
  const apply=(p:Point,n:Point)=>({x:width*(p.x+weight*n.x)+slant*(p.y+weight*n.y),y:p.y+weight*n.y});
  return loop.map(({a,b,c,d},i)=>{
    const l=offsets[i]!,r=offsets[(i+1)%loop.length]!;
    return {a:apply(a,l),b:apply(b,l),c:apply(c,r),d:apply(d,r)};
  });
}
const coord=(p:Point)=>Number(p.x.toFixed(5))+" "+Number(p.y.toFixed(5));
export function pathFor(shape:Shape){
  return shape.map(loop=>"M"+coord(loop[0]!.a)+loop.map(({b,c,d})=>
    "C"+coord(b)+" "+coord(c)+" "+coord(d)).join("")+"Z").join("");
}
export function opticalFamily(symbol:string){
  if((symbol!=="x"&&symbol!=="o"&&symbol!=="2")||
      face.sourceSha256!=="6075562b771f8b82f0c179e363389684f2dd09de30038269e2628e504bd7be0f")
    throw new LayoutGap(symbol,"Use a registered family and its original outlines.");
  const masters=([0,1,2] as const).map(i=>register(symbol,i));
  function sample(level:number,axes:Variation=native){
    const {width,weight,slant}=axes;
    if(![level,width,weight,slant].every(Number.isFinite)||level<0||level>2||
        width<.85||width>1.15||weight< -5||weight>8||Math.abs(slant)>.16)
      throw new LayoutGap(symbol,"Keep this trial inside the measured range of its four controls.");
    const start=Math.min(1,Math.floor(level)),t=level-start;
    const a=masters[start]!,b=masters[start+1]!;
    const fixed=weight===0&&width===1&&slant===0;
    const shape=a.shape.map((original,j)=>{
      const loop=fixed?original:vary(original,axes);
      const other=fixed?b.shape[j]!:vary(b.shape[j]!,axes);
      return loop.map((c,i)=>{
        const q=other[i]!;
        return {a:point(c.a,q.a,t),b:point(c.b,q.b,t),c:point(c.c,q.c,t),d:point(c.d,q.d,t)};
      });
    });
    // Bypass even rounding in a cubic split at the three native stops.
    const exact=fixed&&Number.isInteger(level)?masters[level]:undefined;
    return {shape,d:exact?.d??pathFor(shape),advance:exact?.g.width??width*mix(a.g.width,b.g.width,t),
      glyph:exact?.g.id};
  }
  return {sample,masters};
}
