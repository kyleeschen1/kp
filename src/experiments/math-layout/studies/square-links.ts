import {LayoutGap} from "../layout-values.ts";
import {stages} from "../course/complete-square.ts";
import {denominator} from "../night/substitution.ts";
import {part,row,exp,type Form} from "../course/catalog.ts";
import {library} from "./inventory.ts";

export const reason=library.get("complete.square");
export const roles=["linear","constant"] as const;
export type Role=typeof roles[number];
export type Context=
  | {kind:"gaussian";exponent:"negative"|"positive"}
  | {kind:"conic";cross:number}
  | {kind:"optimization";lower:number|null;objective:"minimum"|"maximum"};
export type Passage={
  edition:string;name:string;label:string;question:string;variable:string;b:number;c:number;
  use:"roots"|"integral"|"table"|"problem"|Context;older?:string;
};
const [leading,linear,constant]=stages[0]!.left;
if(leading!==1)throw new LayoutGap("roots","Use a monic polynomial for this explanation.");
const algebra={name:"Algebra",question:"Where does this quadratic cross zero?",variable:"x",use:"roots"} as const;
const b=denominator.derivative(0),c=denominator.q(0);

const originals:readonly Passage[]=[
  {...algebra,edition:"roots.2",label:"Find both roots",b:linear,c:constant,older:"roots.1"},
  {edition:"integrals.1",name:"Calculus",label:"Integrate a reciprocal",
    question:"What change of variable will turn this denominator into 1 plus a square?",variable:"t",b,c,use:"integral"},
  {edition:"table.1",name:"Reference table",label:"Read the shift",variable:"z",b,c,use:"table",
    question:"Which part of the quadratic determines the shift?"},
  {edition:"problem.1",name:"Problem",label:"Recover the constant",variable:"r",b:-8,c:13,use:"problem",
    question:"Once the square is complete, what number remains outside?"},
  {...algebra,edition:"roots.1",label:"Find both roots · first edition",b:4,c:3}
];
export const applications:readonly Passage[]=[
  {edition:"gaussian.1",name:"Gaussian kernel",label:"Find the center",variable:"s",b:6,c:5,
    question:"Where is exp(−(s² + 6s + 5)) largest?",use:{kind:"gaussian",exponent:"negative"}},
  {edition:"conic.1",name:"Conic",label:"Read the circle",variable:"x",b:6,c:5,
    question:"Where is the center of x² + 6x + 5 + y² = 0?",use:{kind:"conic",cross:0}},
  {edition:"minimum.1",name:"Optimization",label:"Minimize a loss",variable:"v",b:-8,c:13,
    question:"Which real input minimizes v² − 8v + 13?",use:{kind:"optimization",lower:null,objective:"minimum"}}
];
export const near:readonly Context[]=[
  {kind:"gaussian",exponent:"positive"},{kind:"conic",cross:1},{kind:"optimization",lower:5,objective:"minimum"}
];

function sign(n:number){return (n<0?"−":"+")+Math.abs(n);}
export function complete(p:Passage){
  const {b,c,variable:x}=p;
  const h=b/2,lift=h*h,outside=c-lift;
  if(!/^[a-z]$/.test(x)||![b,c,h,lift,outside].every(Number.isSafeInteger)||!h)
    throw new LayoutGap(p.edition,"Use the bounded integer shifts in these readings.");
  const original=row(exp(x),part("linear",sign(b)+x),part("constant",sign(c)));
  const grouped=exp(row("(",x,part("linear",sign(h),"shift"),")"));
  const corrected=row(grouped,part("constant",sign(c)),part("linear",sign(-lift),"correction"));
  // Both the constant and the linear coefficient determine this number.
  const result=row(grouped,part("constant",part("linear",sign(outside),"offset.linear")));
  const forms:Form[]=[["As written",original],["Keep the value",corrected],["Collect constants",result]];
  return {h,lift,outside,forms,original,grouped,result};
}

const gap=(message:string)=>({kind:"gap",message} as const);
const valid=(message:string)=>({kind:"linked",message} as const);
export function compatibility(p:Passage){
  const {h,lift,outside}=complete(p);
  const context=p.use;
  if(typeof context==="string"){
    switch(context){
      case "roots":{
        const d=Math.sqrt(-outside);
        if(!Number.isSafeInteger(d)||d===0)return gap("This reading needs two distinct integer roots.");
        return valid("The square must equal "+(-outside)+". Its input can be "+d+" or −"+d+
          ". The roots are "+(-h-d)+" and "+(-h+d)+".");
      }
      case "integral":
        if(!(outside>0)||Math.sqrt(outside)!==2||h!==1)return gap("The substitution in this reading needs shift 1 and a positive remainder of 4.");
        return valid("Set u = (t + 1)/2. The denominator becomes 4(1 + u²) and dt becomes 2 du. The quotient leaves a factor of one half.");
      case "table":return valid("Half of "+p.b+" gives the shift "+h+". The constant "+p.c+" affects the outside term only.");
      case "problem":return valid("The square supplies "+lift+". Subtract it from "+p.c+" to get "+outside+".");
    }
  }
  switch(context.kind){
    case "gaussian":
      if(context.exponent!=="negative")return gap("A positive leading quadratic in the exponent grows in the tails. It cannot define a Gaussian density on the real line.");
      return valid("With the negative exponent the tails decay. The kernel peaks at "+(-h)+". A density would also need a normalizing factor.");
    case "conic":
      if(context.cross!==0)return gap("An xy term makes the shift in x depend on y. This fixed shift alone cannot prove that the conic is a circle.");
      if(!(outside<0))return gap("The proposed circle needs a positive squared radius.");
      return valid("The coefficient of y² is 1 and there is no xy term. The center is ("+(-h)+", 0) and the radius is "+Math.sqrt(-outside)+".");
    case "optimization":
      if(context.objective!=="minimum")return gap("This upward quadratic has no maximum on a right half-line or the whole real line.");
      if(context.lower!==null&&(!Number.isFinite(context.lower)||context.lower> -h))
        return gap("With v ≥ "+context.lower+", the stationary point "+(-h)+" is outside the feasible set. Check the boundary.");
      return valid("The square is nonnegative and zero is attainable. The minimum "+outside+" occurs at "+p.variable+" = "+(-h)+".");
  }
}

export const passages=[...originals,...applications];
export function reference(p:Passage){
  const result=compatibility(p);
  if(result.kind==="gap")throw new LayoutGap(p.edition,result.message);
  return {from:p.edition,to:reason.id,revision:reason.revision,binding:{x:p.variable,b:p.b,c:p.c},claim:result.message};
}
const edges=passages.map(reference);
export function backlinks(revision:string){
  if(revision!==reason.revision)throw new LayoutGap("rev","This revision of the reason is unavailable.");
  return edges.filter(e=>e.revision===revision);
}
export function passage(edition:string){
  const p=passages.find(p=>p.edition===edition);
  if(!p)throw new LayoutGap("edition","Choose an existing edition. An old link cannot silently open a different one.");
  return p;
}

export function readAt(edition:string,role:string,show:string,revision=reason.revision){
  const p=passage(edition);
  const edge=backlinks(revision).find(link=>link.from===p.edition);
  if(!edge)throw new LayoutGap("visit","This edition has no checked link to the reason.");
  if(role!=="constant"&&role!=="linear")throw new LayoutGap("role","Choose the linear coefficient or the constant.");
  if(show!=="reason"&&show!=="passage")throw new LayoutGap("show","Choose a passage or its reason.");
  return Object.freeze({edition:p.edition,role,show,revision:edge.revision});
}
export type Address=ReturnType<typeof readAt>;
export const bookUrl=(a:Address)=>"?"+new URLSearchParams({view:"books",edition:a.edition,role:a.role,show:a.show,rev:a.revision});
export function opening(params:URLSearchParams){
  return readAt(params.get("edition")??"roots.2",params.get("role")??"linear",
    params.get("show")??"passage",params.get("rev")??reason.revision);
}
