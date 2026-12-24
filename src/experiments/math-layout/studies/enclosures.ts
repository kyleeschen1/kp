import {createKpFunctionWrapReceptionPlan,kpCanonicalFunctionWrapMotionProfile as profile}
  from "../../../animation/function-wrap-motif.ts";
import {createKpScalarParameter,defineKpTypedFunction} from "../../../math/typed-semantic-math.ts";
import {smooth,windowProgress} from "../../../rendering/equation-linear-rearrangement-frame.ts";
import {readNotation} from "../latex/notation.ts";
import {orders} from "../course/composition.ts";
import {typeset} from "../face/typeset.ts";
import {extent,type Box,type Bounds} from "../face/box.ts";
import {stretch} from "../face/stretch.ts";
import {em} from "../face/math-face.ts";
import {opticalSize,LayoutGap} from "../layout-values.ts";
import type {Notation} from "../cases.ts";

export type Treatment="print"|"close"|"bounded";
export type Argument="x"|"nested"|"fraction";
type Drawing={width:number;bounds:Bounds};
export type Leaf=Drawing&{kind:"leaf";box:Box};
export type Call=Drawing&{
  kind:"call";name:string;head:Leaf;body:Leaf|Call;scale:number;offset:number;
  sides:readonly [Side,Side];
};
type Side={id:"leading"|"trailing";x:number;y:number;width:number;height:number}&
  ({kind:"print";box:Box}|{kind:"close";path:string});
const axis=em("AxisHeight");
function leaf(n:Notation):Leaf{
  const box=typeset(n);
  return {kind:"leaf",box,bounds:extent(box.marks),width:box.width};
}

// The two tips point inward. The outer edge is circular near mid-height
// and the return curve tapers toward each tip with a single closed fill.
function curve(w:number,h:number){
  const half=h/2,weight=.051,tip=.014;
  return `M${w} 0 C${w*.21} ${h*.128} 0 ${h*.32} 0 ${half} S${w*.21} ${h*.872} ${w} ${h}
    L${w+tip} ${h-tip} C${w*.5} ${h*.838} ${weight} ${h*.68} ${weight} ${half}
    S${w*.5} ${h*.162} ${w+tip} ${tip} Z`;
}
function surround(name:string,body:Call|Leaf,treatment:Treatment,depth:number):Call{
  const head=leaf(name),print=treatment==="print";
  const factor=(n:number)=>opticalSize(1,treatment==="bounded"?"bounded":"standard",n,.5);
  const scale=factor(depth+1)/factor(depth);
  const b=body.bounds;
  let start:Side,end:Side,offset:number,width:number;
  if(print){
    const span=2*Math.max(-b.top-axis,b.bottom+axis)+.04;
    const glyph=(id:"leading"|"trailing",x:number):Side=>{
      const box=stretch(id,id==="leading"?"(":")",span,0);
      return {id,kind:"print",x,y:-box.rise,width:box.width,height:box.rise+box.depth,box};
    };
    start=glyph("leading",head.width);
    offset=start.x+start.width+.045;
    end=glyph("trailing",offset+body.width+.045);
    width=end.x+end.width;
  }else{
    const y=Math.min(b.top*scale-.145,-.607),bottom=Math.max(b.bottom*scale+.145,.14);
    const height=bottom-y,w=Math.min(.30,.154+.054*height);
    const x=Math.max(head.width,head.bounds.right+.06);
    const clearance=.193;
    const path=curve(w,height);
    offset=x+clearance-b.left*scale;
    start={id:"leading",kind:"close",width:w,height,x,y,path};
    end={...start,id:"trailing",x:offset+b.right*scale+clearance-w};
    width=end.x+w+.07;
  }
  const bounds={left:head.bounds.left,top:Math.min(head.bounds.top,start.y),
    bottom:Math.max(head.bounds.bottom,start.y+start.height),right:width};
  return {kind:"call",name,head,body,bounds,scale,offset,width,sides:[start,end]};
}

export function enclosure(argument:Argument,treatment:Treatment){
  const item=leaf(argument==="fraction"?{numerator:"x+1",denominator:"2"}:"x");
  const inside=argument==="nested"?surround("g",surround("h",item,treatment,2),treatment,1):item;
  return surround("f",inside,treatment,0);
}
export const reception=createKpFunctionWrapReceptionPlan({id:"inspect-argument",direction:"forward",branches:[{
  id:"apply",argumentEntityIds:["argument"],syntaxEntityIds:["function"],
  enclosureEntityRoles:[{entityId:"leading",side:"leading"},{entityId:"trailing",side:"trailing"}]
}]});
export function receive(t:number){
  if(!(t>=0&&t<=1))throw new LayoutGap("argument","Choose a valid point during reception.");
  const enter=(phase:{start:number;end:number})=>smooth(windowProgress(t,phase.start,phase.end));
  const material=enter(profile.materialTransit),sides=enter(profile.enclosureReception),syntax=enter(profile.syntaxResolution);
  const outside=1-sides;
  return {material,sides,syntax,scale:1+outside*(profile.enclosureReception.initialScale-1),offset:.42*outside};
}

export function context(kind:"group"|"application"|"product"){
  const t=createKpScalarParameter({id:"composition.t",name:"t"}),f=orders.fg.outer;
  if(f.source.value.kind!=="scalar-expression")throw new LayoutGap("f","Choose a scalar output.");
  const declaration=kind==="application"?defineKpTypedFunction({id:"composition.f",name:"f",parameters:[t],output:f.source.value}):
    createKpScalarParameter({id:"coefficient.f",name:"f"});
  const text=kind==="group"?"(x)":"f(x)";
  const result=readNotation(text,new Map([["f",{role:kind,value:declaration}]]));
  if(result.kind!=="read"||result.resolution.kind!=="resolved"||result.resolution.tree.op!==kind)
    throw new LayoutGap("meaning","Declare the meaning of the head before choosing a reading.");
  return {kind,text,value:kind==="group"?2:kind==="application"?f.apply(2):4*2};
}
