import {composeKpCompleteCodeSourceProjection} from "../../../semantic/code-source-projection.ts";
import {tokenizeKpTypeScriptSource} from "../../../semantic/typescript-source-tokens.ts";
import {LayoutGap} from "../layout-values.ts";

type Atom={id:string;text:string};
const declaration=(name:"total"|"subtotal"):Atom[]=>[
  {id:name+".const",text:"const"},{id:name+".declaration",text:name},{id:name+".assign",text:"="}
];
const product=[{id:"price",text:"price"},{id:"times",text:"*"},{id:"quantity",text:"quantity"}];
const addition=[{id:"plus",text:"+"},{id:"shipping",text:"shipping"},{id:"total.stop",text:";"}];
const use={id:"subtotal.read",text:"subtotal"};
const words=(atoms:Atom[])=>atoms.map(a=>a.text).join(" ").replace(" ;",";");

// The supported edit has one straight-line scope and three direct
// number inputs. No executable source is accepted from the reader.
export function verifyScope(taken:readonly string[],directNumbers:boolean){
  if(taken.includes("subtotal"))
    throw new LayoutGap("subtotal","This scope already binds subtotal. Choose a fresh name.");
  if(!directNumbers)
    throw new LayoutGap("price","A getter or a call needs a separate evaluation-order check.");
  return {declaration:"subtotal.declaration",reference:use.id};
}
export function evaluate(price:number,quantity:number,shipping:number){
  const subtotal=price*quantity,total=subtotal+shipping;
  if(![price,quantity,shipping,subtotal,total].every(Number.isSafeInteger))
    throw new LayoutGap("total","Use small integers throughout this exercise.");
  return {subtotal,total,direct:price*quantity+shipping};
}

function statement(name:"subtotal"|"total",rhs:Atom[],tail:Atom[],columns:number,indent:number){
  const head=declaration(name),atoms=[...head,...rhs,...tail];
  const whole=words(atoms),more=" ".repeat(indent);
  let sourceText=whole;
  if (whole.length>columns) {
    const line=words([...rhs,...tail]);
    // On wrap, put the trailing addition below the product so the
    // multiplication can move right of the declaration before crossing it.
    const separate=name==="total"&&rhs===product;
    sourceText=words(head)+"\n"+more+(!separate&&line.length+indent<=columns?line:
      words(rhs)+"\n"+more+words(tail));
  }
  if(sourceText.split("\n").some(s=>s.length>columns))
    throw new LayoutGap("columns","The longest indivisible expression does not fit.");
  const tokens=tokenizeKpTypeScriptSource(sourceText).map((token,i)=>{
    const occurrence=atoms[i];
    if(!occurrence||occurrence.text!==token.text)
      throw new LayoutGap(name,"The syntax stream disagrees with the declared edit.");
    return {...token,id:occurrence.id};
  });
  if(tokens.length!==atoms.length)throw new LayoutGap(name,"Incomplete token coverage.");
  return {sourceText,tokens,entities:tokens.map(t=>({id:t.id,kind:t.kind,label:t.text,
    sourceRange:{startOffset:t.startOffset,endOffset:t.endOffset}}))};
}
export function revision(after:boolean,columns:number,indent:number){
  if(!Number.isInteger(columns)||columns<22||![2,4].includes(indent))
    throw new LayoutGap("code","Use 22 or more columns and a continuation of two or four spaces.");
  const fragments=after?[
    statement("subtotal",product,[{id:"subtotal.stop",text:";"}],columns,indent),
    statement("total",[use],addition,columns,indent)
  ]:[statement("total",product,addition,columns,indent)];
  const projection=composeKpCompleteCodeSourceProjection({
    id:after?"extracted":"original",separator:"\n",fragments,tokenId:t=>t.id
  });
  const tokens=projection.tokens.map(token=>{
    const lines=projection.sourceText.slice(0,token.startOffset).split("\n");
    return {...token,x:lines.at(-1)!.length,y:lines.length-1};
  });
  return {...projection,tokens,lines:projection.sourceText.split("\n").length};
}
type Token=ReturnType<typeof revision>["tokens"][number];
const ease=(x:number)=>{
  const f=Math.max(0,Math.min(1,x));
  return f*f*(3-2*f);
};
const place=(token:Token)=>({x:token.x,y:token.y});
const towards=(a:number,b:number,t:number)=>a+(b-a)*t;

export function extraction(columns:number,indent:2|4) {
  const binding=verifyScope(["price","quantity","shipping","total"],true);
  const before=revision(false,columns,indent),after=revision(true,columns,indent);
  const newLines=after.tokens.find(t=>t.id==="total.const")!.y;
  const grouped=new Set(product.map(t=>t.id));
  const first=before.tokens.find(t=>t.id==="price")!;
  const pass=before.tokens.find(t=>t.id==="total.assign")!.x+2;
  const tracks=after.tokens.map(token=>{
    const original=before.tokens.find(t=>t.id===token.id);
    if(original&&original.text!==token.text)throw new LayoutGap(token.id,"A retained occurrence changed its spelling.");
    const end=place(token),start=original?place(original):end;
    const room=original?{...start,y:start.y+newLines}:end;
    const carried=grouped.has(token.id);
    return {token,carried,inserted:!original,points:[start,room,carried?end:room,end]};
  });
  return {before,after,binding,tracks,lines:Math.max(before.lines+newLines,after.lines),
    sample:(p:number)=>{
      if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("code","Choose a position from zero to one.");
      const beat=p*3,i=Math.min(2,Math.floor(beat)),f=ease(beat-i);
      return tracks.map(({points,inserted,token,carried})=>{
        const a=points[i]!,b=points[i+1]!;
        let x=towards(a.x,b.x,f),y=towards(a.y,b.y,f);
        if(carried&&i===1){
          const lane=a.x-first.x+pass;
          const time=beat-i;
          const leave=first.y===0?0:.3;
          x=towards(a.x,lane,leave===0?1:ease(time/leave))+(b.x-lane)*ease((time-.7)/.3);
          y=towards(a.y,b.y,ease((time-leave)/(.7-leave)));
        }
        // Clear the emerging use of subtotal before closing a wrapped line.
        if(i===2&&a.y!==b.y&&addition.some(item=>item.id===token.id)){
          x=towards(a.x,b.x,ease((beat-2)*2));
          y=towards(a.y,b.y,ease((beat-2.5)*2));
        }
        return {id:token.id,x,y,reveal:inserted?ease(beat-2):1};
      });
    }};
}
