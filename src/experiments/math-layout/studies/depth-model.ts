import {resolveKpSemanticSalience} from "../../../animation/semantic-salience-resolver.ts";
import type {Notation} from "../cases.ts";
import {part,row} from "../course/proof-tracks.ts";
import {extent,ink,type Piece} from "../face/box.ts";
import {typeset} from "../face/typeset.ts";
import {LayoutGap} from "../layout-values.ts";

export type Example="outside"|"inside"|"root";
export type Separation="lift"|"spread"|"flat";
const index=(id:string)=>part("index",{occurrence:id,glyph:"j"});
const summation:Notation=part("sum",{operator:"sum",lower:index("declaration")});
const item:Notation=part("item",{base:"x",sub:index("reference")});
const square=(base:Notation):Notation=>part("power",{base:part("base",base),sup:part("exponent","2")});
const plus=(occurrence:string)=>part("addition",{glyph:"+",occurrence});
const argument=part("argument",row("x",plus("upper"),"1"));
const numerator=part("numerator",square({parentheses:argument}));
const denominator=part("denominator",row("a",plus("lower"),"b"));
const expressions={
  outside:square({parentheses:row(summation,item)}),
  inside:row(summation,square(item)),
  root:part("roof",{root:part("division",{numerator,denominator})})
};
const planes={
  outside:["exponent","base","sum","item"],
  inside:["exponent","sum","item"],
  root:["roof","division","exponent","base","argument","denominator"]
} as const;
type Plane=typeof planes[Example][number];
const separation:Record<Plane,number>={exponent:0,base:1.45,sum:.9,item:2.1,
  roof:3.8,division:-.65,argument:2.25,denominator:-2.4};
function owns(m:Piece,names:readonly Plane[]){
  const name=m.roles.find(r=>names.some(n=>n===r));
  const plane=names.find(n=>n===name);
  if(!plane)throw new LayoutGap(m.occurrence,"Name a single physical owner for this layer.");
  return plane;
}
export function depthPlan(example:Example){
  const formula=expressions[example];
  const box=typeset(formula);
  const cx=box.width/2,cy=(box.depth-box.rise)/2;
  const layers=planes[example].map(id=>{
    const marks=box.marks.filter(m=>owns(m,planes[example])===id);
    if(!marks.length)throw new LayoutGap(id,"A depth layer needs a visible participant.");
    const bounds=extent(marks);
    const base=marks.every(m=>m.roles.includes("base"));
    return {id,marks,bounds,base};
  });
  const joins:readonly [Plane,Plane][]=example==="root"?
    [["roof","division"],["division","base"],["division","denominator"],["base","argument"],["exponent","base"]]:
    example==="outside"?[["exponent","base"],["base","sum"],["base","item"]]:[["exponent","item"],["sum","item"]];
  return {example,formula,box,cx,cy,layers,joins};
}
export type DepthPlan=ReturnType<typeof depthPlan>;
export function paintRole(m:Piece,role:string,cross:boolean){
  const link=cross&&(m.roles.includes("index")||m.roles.includes("addition"));
  const focus=m.roles.includes(role);
  return resolveKpSemanticSalience({baseLevel:"normal",presence:1,
    identityFamily:link?"blue":focus?"red":"neutral",signals:focus||link?["focused"]:[]}).state;
}

// Orthographic projection of rotateX(pitch) rotateY(yaw) translateZ(z).
// Paint and wires sample the same camera. No glyph measurements mid-turn.
export function depthPose(plan:DepthPlan,p:number,angle:number,mode:Separation){
  if(!Number.isFinite(p)||p<0||p>1||!Number.isFinite(angle)||Math.abs(angle)>42)
    throw new LayoutGap(plan.example,"Use the available tilt and separation range.");
  const t=mode==="flat"?0:p*p*(3-2*p);
  const pitch=t*32*Math.PI/180,yaw=t*angle*Math.PI/180;
  const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
  const layers=plan.layers.map(layer=>{
    const z=t*(mode==="lift"?layer.base?(plan.example==="root"?.39:1.95):0:separation[layer.id]);
    function project(x:number,y:number){
      const u=x-plan.cx,v=y-plan.cy;
      return {x:a*u+b*z,y:d*b*u+c*v-d*a*z,localX:x,localY:y};
    }
    const css=`rotateX(${pitch}rad) rotateY(${yaw}rad) translateZ(${z}em)`;
    // Compare parallel layers in the common untilted frame. A bounds
    // overlap warns of possible occlusion, not a claim of colliding ink.
    const bounds=layer.marks.map(m=>{
      const q=ink(m),dx=b/a*z,dy=-d/(a*c)*z;
      return {left:q.left+dx,right:q.right+dx,top:q.top+dy,bottom:q.bottom+dy};
    });
    return {...layer,z,css,project,projectedBounds:bounds};
  });
  const overlap=(a:ReturnType<typeof ink>,b:ReturnType<typeof ink>)=>
    Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left))*
      Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  const risk=layers.some((l,i)=>layers.slice(i+1).some(r=>l.z!==r.z&&
    l.projectedBounds.some((q,j)=>r.projectedBounds.some((s,k)=>
      overlap(q,s)>overlap(ink(l.marks[j]!),ink(r.marks[k]!))+1e-9))));
  const edges=plan.joins.map(([from,to])=>{
    const source=layers.find(l=>l.id===from)!,target=layers.find(l=>l.id===to)!;
    const end=(layer:typeof source,right:boolean)=>{
      const {left,top,bottom,right:r}=layer.bounds;
      if(layer.id==="roof")return layer.project(ink(layer.marks[1]!).left,top);
      if(from==="roof")return layer.project(left,top);
      if(layer.id==="exponent")return layer.project(left+.03,bottom);
      if(from==="exponent"&&layer.id==="base")return layer.project(ink(layer.marks.at(-1)!).left,top);
      if(from==="exponent")return layer.project(ink(layer.marks[0]!).right,top+.05);
      if(layer.id==="base"){
        const outer=to==="item"?layer.marks.at(-1)!:layer.marks[0]!;
        const b=ink(outer);
        return layer.project(to==="item"?b.right:b.left,(top+bottom)/2);
      }
      if(from==="base")return layer.project(to==="item"?r:left,(top+bottom)/2);
      const side=from==="division"&&to==="denominator"?1:-1;
      return layer.project((left+r)/2+(right?.1:-.1)*(r-left),side*(right?1:-1)>0?top:bottom);
    };
    return {from,to,start:end(source,false),end:end(target,true),visible:source.z!==target.z};
  });
  return {layers,edges,risk};
}
