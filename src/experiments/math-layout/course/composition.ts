import { compileExpression } from "../../../math/expression.ts";
import { createKpScalarParameter } from "../../../math/typed-semantic-math.ts";
import { LayoutGap } from "../layout-values.ts";
import { interpret } from "../latex/meaning.ts";
import { readNotation } from "../latex/notation.ts";
import { projectMath } from "../latex/projection.ts";
import { destinations } from "../latex/replacement.ts";
import type { Written } from "../latex/written.ts";
import { distributionMs,splitMs } from "../lesson-time.ts";
import { part,row,type Proof } from "./proof-tracks.ts";
import type { Notation } from "../cases.ts";

export type Order="fg"|"gf";
const definitions={f:"t^2+t",g:"t+1"};
const scalar=(name:string)=>({role:"argument",value:createKpScalarParameter({id:"composition."+name,name})});
function read(s:string){
  const r=readNotation(s,new Map([["x",scalar("x")],["t",scalar("t")]]));
  if(r.kind!=="read"||r.resolution.kind!=="resolved")throw new LayoutGap("composition","Use a declared expression.");
  return r;
}
function fn(name:"f"|"g"){
  const source=read(definitions[name]);
  if(source.value.kind!=="scalar-expression")throw new LayoutGap(name,"Choose a scalar function.");
  const evaluate=compileExpression(source.value.expression);
  return {name,source,apply:(t:number)=>evaluate({t})};
}

const functions={f:fn("f"),g:fn("g")};
const entry=read("x");
function compose(order:Order){
  const outer=functions[order==="fg"?"f":"g"],inner=functions[order==="fg"?"g":"f"];
  const argument=destinations(inner.source,"t",entry);
  if(entry.value.kind!=="scalar-expression"||argument.kind!=="ready")throw new LayoutGap("x","Check the input.");
  const value=interpret(inner.source.written,new Map([["t",{role:"input",value:entry.value}]]));
  const mapping=destinations(outer.source,"t",inner.source);
  if(mapping.kind!=="ready"||value.kind!=="scalar-expression")throw new LayoutGap("composition","Check the inner expression.");
  const result=interpret(outer.source.written,new Map([["t",{role:"inner result",value}]]));
  if(result.kind!=="scalar-expression")throw new LayoutGap("composition","Check the composed expression.");
  const evaluate=compileExpression(result.expression);

  function project(w:Written,input:(index:number)=>Notation,sites:readonly Written[],named=true):Notation{
    const child=(n:Written)=>project(n,input,sites,named);
    const leaf=(id:string,text:string)=>named?part(id,text):text;
    const index=sites.indexOf(w);
    if(index!==-1)return input(index);
    if(w.kind==="number")return leaf("extra",w.literal);
    if(w.kind==="pair"&&w.op==="+")return row(child(w.left),leaf("join","+"),child(w.right));
    if(w.kind==="script"&&!w.sub&&w.sup?.kind==="number")
      return {base:child(w.base),sup:leaf("power",w.sup.literal)};
    throw new LayoutGap("composition","Use the two chosen polynomial templates.");
  }
  const call=inner.name+"(x)";
  const sites=mapping.sites.map((at,i)=>({at,call:"call."+i,body:"body."+i,source:inner.source.written}));
  const body=project(inner.source.written,()=>"x",argument.sites,false);
  const middle=project(outer.source.written,i=>part(sites[i]!.call,call),mapping.sites);
  const target=project(outer.source.written,i=>part(sites[i]!.body,row("(",body,")")),mapping.sites);
  const repeated=sites.length===2;
  const proof:Proof={
    id:"substitution."+order,
    attention:[...sites.map(s=>s.call),...sites.map(s=>s.body)],
    steps:[
      {name:"Compose",notation:row(part("outer",outer.name+"("),part("call.0",call),part("close",")")),
        reading:outer.name+" applied to "+call+".",
        explain:`Read from the inside. Evaluate ${inner.name} at x first. Its result becomes the argument of ${outer.name}.`},
      {name:"Find inputs",notation:middle,reading:repeated?"Square g of x and add g of x.":"Add 1 to f of x.",
        explain:repeated?"The outer rule squares its input and adds the same input again. Both copies receive exactly the same expression.":
          "The outer rule adds 1 to its input. Here the entire value of f goes into a single position."},
      {name:"Substitute",notation:target,reading:repeated?"The square of x plus one, plus x plus one.":"x squared plus x, then add one.",
        explain:repeated?"The first square covers the whole sum x + 1. Both highlighted groups came from one definition of g.":
          "The first square acts on x alone. Reversing the order puts the added 1 outside that square."}
    ],
    moves:[
      {ms:distributionMs,collect:{outer:"call.0",close:"join"},
        ...(repeated?{copy:{"call.1":"call.0"},split:{join:"close",power:"outer"}}:{split:{join:"close",extra:"close"}})},
      {ms:splitMs,collect:Object.fromEntries(sites.map(s=>[s.call,s.body])),split:Object.fromEntries(sites.map(s=>[s.body,s.call]))}
    ]
  };
  return {outer,inner,sites,proof,at:(x:number)=>({x,inner:inner.apply(x),outer:outer.apply(inner.apply(x)),result:evaluate({x})})};
}

export const orders={fg:compose("fg"),gf:compose("gf")};
export const patterns=(["f","g"] as const).map(name=>row(name+"(t)=",projectMath(functions[name].source.written,false)));

const replacement=read("t");
const locals={t:read(String.raw`\int_0^1(x+t)\,dt`),u:read(String.raw`\int_0^1(x+u)\,du`)};
export function captureExample(renamed:boolean){
  const outer=locals[renamed?"u":"t"];
  const plan=destinations(outer,"x",replacement);
  const original=projectMath(outer.written);
  if(plan.kind==="capture")return {kind:"capture",original,plan,
    message:"The integration variable would bind the incoming t. The integral of t + t would be 1 for every input. Rename the local variable first."} as const;
  const op=outer.operations[0];
  if(plan.kind!=="ready"||op?.kind!=="integral"||op.variable.name!=="u")
    throw new LayoutGap("scope","Use a fresh local integration variable.");
  const wrap=(term:Notation)=>row(part("integral",{operator:"int",lower:"0",upper:"1"}),
    part("left","("),term,part("inside","+u)"),part("d",row({space:"thin"},"du")));
  const proof:Proof={id:"substitution.renamed",attention:["old","incoming"],
    steps:[
      {name:"Rename",notation:wrap(part("old","x")),reading:"Integrate x plus u from zero to one.",
        explain:"The variable u is local. Renaming it throughout the integrand and differential leaves the value unchanged."},
      {name:"Replace",notation:wrap(part("incoming","t")),reading:"Integrate t plus u with respect to u.",
        explain:"Now t stays free. As u goes from 0 to 1, the contribution of t is t, and the contribution of u is one half."},
      {name:"Evaluate",notation:row(part("incoming","t"),part("plus","+"),part("half",{numerator:"1",denominator:"2"})),
        reading:"t plus one half.",explain:"At t = 2 the result is 2.5. The captured expression gave 1, so it could not represent this substitution."}
    ],
    moves:[{ms:splitMs,collect:{old:"incoming"},split:{incoming:"old"}},
      {ms:distributionMs,collect:{integral:"incoming",left:"incoming",inside:"plus",d:"half"},split:{plus:"inside",half:"inside"}}]};
  return {kind:"ready",proof,plan,at:(t:number)=>t+.5} as const;
}
