import type { Notation } from "../cases.ts";
import { LayoutGap,opticalSize,type OpticalScale } from "../layout-values.ts";
import { integral,operators,type LargeOperator } from "../operators.ts";
import { annotate,composeBox,glyphBox,scaleBox,space,verified,type Box,type Placement } from "./box.ts";
import { face,lookup,operatorGlyph,scriptScale,type Depth } from "./math-face.ts";
import variablePairs from "./variable-pairs.generated.json" with { type:"json" };
import openPairs from "./open-pairs.generated.json" with {type:"json"};
import { fraction,limits,matrix,scripts } from "./stack.ts";
import { root,wrap,type Angles } from "./stretch.ts";

type Context={level:Depth;display:boolean;cramped:boolean;optics:OpticalScale;nesting:number;angles:Angles;attached:boolean;openPairs:boolean};
export type TypeOptions={display?:boolean;optics?:OpticalScale;path?:string;angles?:Angles;attached?:boolean;openPairs?:boolean};
const size=(ctx:Context)=>opticalSize(scriptScale(ctx.level),ctx.optics,ctx.nesting,scriptScale(2));
const script=(c:Context):Context=>({...c,level:c.level===0?1:2,display:false});
const inside=(c:Context):Context=>({...c,nesting:c.nesting+1});

type Class="operator"|"open"|"close"|"binary"|"sign"|"relation"|"ordinary"|"punctuation"|"glue";
function atom(n:Notation):Class {
  if(typeof n==="string"){
    if(["=","<",">","≤","≥","≈","≠","→","↦","⇒","∈","∉","⇔","∝"].includes(n))return "relation";
    if(["-","−","+","±","∓","×","⋅","÷","∪","∩"].includes(n))return "binary";
    if(["(","[","{","⌊","⌈","⟨"].includes(n))return "open";
    if([")","]","}","⌋","⌉","⟩"].includes(n))return "close";
    if(n===","||n===";")return "punctuation";
    return "ordinary";
  }
  if("part" in n)return atom(n.notation);
  if("glyph" in n)return atom(n.glyph);
  if("base" in n)return atom(n.base);
  if("space" in n)return "glue";
  if("operator" in n||"sumFrom" in n||"fn" in n||"namedOperator" in n)return "operator";
  return "ordinary";
}
function gap(before:Class|undefined,now:Class,level:Depth){
  if(!before||before==="open"||now==="close"||now==="punctuation")return 0;
  if(before==="operator"&&now!=="open"&&now!=="relation"||now==="operator"&&before==="ordinary")return 3/18;
  if(level)return 0;
  if(now==="relation"||before==="relation")return 5/18;
  if(now==="binary"||before==="binary")return 4/18;
  return before==="punctuation"?3/18:0;
}

type Owner={path:string;role:string;instance?:string};
type Atom={n:Notation;path:string;owners:readonly Owner[]};

// A role can begin on a binary plus and continue into another operand.
// Determine spacing across this entire row before projecting the owners.
function inline(items:Notation[],root:string){
  const list:Atom[]=[];
  function visit(n:Notation,path:string,owners:readonly Owner[]){
    if(path.split(".").length>80)throw new LayoutGap(path,"Use a shallower notation tree.");
    if(typeof n!=="string"&&"part" in n){
      const layers=[{path,role:n.part,...n.instance!==undefined?{instance:n.instance}:{}},...owners];
      if(typeof n.notation==="string")walk([n.notation],path+".part",layers);
      else visit(n.notation,path+".part",layers);
    }else if(typeof n!=="string"&&"row" in n)walk(n.row,path,owners);
    else list.push({n,path,owners});
  }
  function walk(row:Notation[],path:string,owners:readonly Owner[]){
    let i=0;
    for(const n of row){
      if(typeof n==="string")for(const c of n)visit(c,path+"."+i++,owners);
      else visit(n,path+"."+i++,owners);
    }
  }
  walk(items,root,[]);
  return list;
}

const pairs:readonly Readonly<Record<string,number>>[]=variablePairs;
const wider:typeof pairs=openPairs;
function variable(box:Box){
  const m=box.marks[0];
  return m?.kind==="glyph"&&m.x===0&&m.y===0&&m.size===1&&/^[A-Za-z]$/.test(m.symbol)&&
    lookup(m.symbol,m.id,m.level).id===m.glyph.id?m.symbol:"";
}

function sequence(items:Notation[],path:string,ctx:Context):Box{
  const list=inline(items,path);
  const parts:Placement[]=[];
  let x=0,prev:Class|undefined,lastItalic=0,left="";
  for(const [i,{n,path:rowPath,owners}] of list.entries()){
    let tag=atom(n);
    if(tag==="binary"){
      let j=i+1;
      while(j<list.length&&atom(list[j]!.n)==="glue")j++;
      const next=list[j]?.n;
      if(!(prev==="ordinary"||prev==="close")||next===undefined||
        ["relation","close","punctuation"].includes(atom(next)))tag="sign";
    }
    let box=typeof n==="string"?glyphBox(rowPath,n,lookup(n,rowPath,ctx.level),ctx.level):compose(n,rowPath,ctx);
    for(const owner of owners)box=annotate(box,owner.role,owner.path,false,owner.instance);
    if(tag!=="glue")x+=gap(prev,tag,ctx.level);
    // Only a true neighboring pair uses contour clearance. A script can
    // start with a variable, but its trailing ink owns its own advance.
    const right=tag==="ordinary"?variable(box):"";
    if(left&&right)x+=((ctx.openPairs?wider:pairs)[ctx.level]![left+right]??0)/face.units;
    left=box.marks.length===1?right:"";
    parts.push([box,x,0]);
    x+=box.width;lastItalic=box.italic;
    if(tag!=="glue")prev=tag;
  }
  return composeBox(x,parts,lastItalic);
}

function compose(n:Notation,path:string,ctx:Context):Box{
  const {level,display,cramped}=ctx;
  if(path.split(".").length>80)throw new LayoutGap(path,"Use a shallower notation tree.");
  const child=(key:string,item:Notation,c=ctx)=>
    scaleBox(compose(item,path+"."+key,c),size(c)/size(ctx));
  if(typeof n==="string")return sequence([n],path,ctx);
  if("part" in n)return annotate(child("part",n.notation),n.part,path,false,n.instance);
  if("glyph" in n){
    const single=glyphBox(path,n.glyph,lookup(n.glyph,path,level),level);
    return annotate(single,n.occurrence,path,true);
  }
  if("row" in n)return sequence(n.row,path,ctx);
  if("space" in n)return space(3/18);
  if("phantom" in n)return {...child("phantom",n.phantom),marks:[]};
  if("fn" in n||"namedOperator" in n||"upright" in n){
    const word="fn" in n?n.fn:"namedOperator" in n?n.namedOperator:n.upright;
    let x=0;
    const items:Placement[]=[];
    for(const [i,char] of [...word].entries()){
      const id=path+".name"+i;
      const glyph=glyphBox(id,char,lookup(char,id,level,"upright"),level);
      items.push([glyph,x,0]);x+=glyph.width;
    }
    const base=composeBox(x,items);
    if(!("namedOperator" in n))return base;
    const lower=child("lower",n.lower,{...script(ctx),cramped:true});
    return display?limits(base,undefined,lower):scripts(base,undefined,lower,false);
  }
  if("root" in n){
    const body=child("body",n.root,{...inside(ctx),cramped:true});
    const degree=n.index===undefined?undefined:child("index",n.index,{...ctx,display:false,level:2});
    return root(path,body,degree,display,level);
  }
  if("numerator" in n){
    const c=display?{...ctx,display:false}:script(ctx);
    const top=child("numerator",n.numerator,c);
    const bottom=child("denominator",n.denominator,{...c,cramped:true});
    return fraction(path,top,bottom,display,level);
  }
  if("base" in n){
    const base=child("base",n.base);
    const sup=n.sup===undefined?undefined:child("sup",n.sup,script(ctx));
    const sub=n.sub===undefined?undefined:child("sub",n.sub,{...script(ctx),cramped:true});
    return scripts(base,sup,sub,cramped);
  }
  if("parentheses" in n)return wrap(path,"(",")",child("inside",n.parentheses,inside(ctx)),level);
  if("fenced" in n)return wrap(path,n.left,n.right,child("inside",n.fenced,inside(ctx)),level,ctx.angles);
  if("matrix" in n){
    const rows=n.matrix.map((r,i)=>r.map((cell,j)=>child("cell"+i+"."+j,cell,{...ctx,display:false})));
    return wrap(path,"[","]",matrix(path,rows),level);
  }
  const spec:LargeOperator="sumFrom" in n?{operator:"sum",lower:n.sumFrom,upper:n.to}:n;
  const upper=spec.upper===undefined?undefined:child("upper",spec.upper,script(ctx));
  const lower=spec.lower===undefined?undefined:child("lower",spec.lower,{...script(ctx),cramped:true});
  const symbol=operators[spec.operator];
  const base=glyphBox(path+".operator",symbol,operatorGlyph(symbol,path,display),level);
  const stack=spec.limits==="stack"||spec.limits===undefined&&display&&!integral(spec.operator);
  return stack?limits(base,upper,lower):scripts(base,upper,lower,false,true,ctx.attached&&integral(spec.operator));
}

export function typeset(n:Notation,options:TypeOptions={}){
  const path=options.path??"root";
  const ctx:Context={display:options.display??true,cramped:false,level:0,optics:options.optics??"standard",nesting:0,
    angles:options.angles??"font",attached:options.attached??true,openPairs:options.openPairs??false};
  return verified(compose(n,path,ctx),path);
}
