import {composeKpCompleteCodeSourceProjection} from "../../../semantic/code-source-projection.ts";
import {tokenizeKpTypeScriptSource} from "../../../semantic/typescript-source-tokens.ts";
import {LayoutGap} from "../layout-values.ts";
import {number} from "../night/dom.ts";
import {evaluateRow,type TestInput} from "./definition.ts";

export type Statement={
  id:string;code:string;name:string;value:string;reason:string;
  link?:string;occurrences?:readonly string[];
};
export function program(id:string,statements:readonly Statement[]){
  if(!statements.length||new Set(statements.map(s=>s.id)).size!==statements.length)
    throw new LayoutGap(id,"Name each distinct statement once.");
  const fragments=statements.map(({id:key,code:sourceText,occurrences})=>{
    const tokens=tokenizeKpTypeScriptSource(sourceText).map((t,k)=>({
      ...t,id:occurrences?.[k]??key+"."+k,statement:key
    }));
    if(!tokens.length||occurrences&&tokens.length!==occurrences.length)
      throw new LayoutGap(key,"Bind every lexical occurrence of this statement.");
    const entities=tokens.map(({id,kind,text,startOffset,endOffset})=>({id,kind,label:text,sourceRange:{startOffset,endOffset}}));
    return {sourceText,tokens,entities};
  });
  const source=composeKpCompleteCodeSourceProjection({id,fragments,separator:"\n",tokenId:t=>t.id});
  return {id,statements,source};
}
export type Program=ReturnType<typeof program>;
export function functionCode(x:TestInput){
  const {inner,result}=evaluateRow(x);
  const square=inner*inner;
  if(square+inner!==result)throw new LayoutGap("compose","Recheck the body against the function.");
  return program("compose",[
    {id:"input",code:"function compose(x) {",name:"Enter",value:"x = "+number(x),reason:"Bind the input for this call.",link:"definitions"},
    {id:"inner",code:"  const t = x + 1;",name:"Add one",value:"t = "+number(inner),reason:"Compute the value of g once.",link:"replace"},
    {id:"square",code:"  const square = t * t;",name:"Square",value:"square = "+number(square),reason:"The entire value of t supplies both factors.",link:"square"},
    {id:"result",code:"  return square + t;\n}",name:"Return",value:"return "+number(result),reason:"Add the original t and return the result.",link:"check"}
  ]);
}

const escape=(s:string)=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export function selectable({source,statements}:Program){
  let start=0;
  const lines=statements.map(({id,code})=>{
    const tokens=source.tokens.filter(t=>t.statement===id);
    const offset=start;
    if(source.sourceText.slice(offset,offset+code.length)!==code)throw new LayoutGap(id,"Align the complete statement with the composed projection.");
    start+=code.length+1;
    let i=0,s="";
    for(const t of tokens){
      s+=escape(code.slice(i,t.startOffset-offset));
      s+=`<span data-word="${escape(t.id)}" class="${t.kind}">${escape(t.text)}</span>`;
      i=t.endOffset-offset;
    }
    return `<span data-instruction="${escape(id)}">${s+escape(code.slice(i))}</span>`;
  });
  return `<pre class="listing"><code>${lines.join("\n")}</code></pre>`;
}
export function linkListing(host:HTMLElement,select:(statement:number)=>void){
  const rows=[...host.querySelectorAll<HTMLElement>("[data-instruction]")];
  for(const [k,row] of rows.entries())row.onclick=()=>{
    if(document.getSelection()?.isCollapsed!==false)select(k);
  };
  return (index:number)=>rows.forEach((row,j)=>row.toggleAttribute("data-active",index===j));
}
