import {sourceFields,countFields} from "../course/author-source.ts";
import {LayoutGap} from "../layout-values.ts";
import {number} from "../night/dom.ts";
import {evaluateRow,initialInput,inputs,isInput,type TestInput} from "./definition.ts";
import {orders} from "../course/composition.ts";

const fields=["version","input","assumes"] as const;
type Background=readonly ["arithmetic"]|readonly ["arithmetic","squaring"];
export type ArticleSource=Readonly<{version:1;input:TestInput;assumes:Background}>;
const short:Background=Object.freeze(["arithmetic","squaring"] as const);
const long:Background=Object.freeze(["arithmetic"] as const);
export function article(x:TestInput,expand=false):ArticleSource{
  if(!isInput(x))throw new LayoutGap("input","Choose a whole number from −4 to 5.");
  return Object.freeze({version:1,input:x,assumes:expand?long:short});
}
export const original=article(initialInput);
export const signedExample=article(-3,true);
export const explainsSquare=(s:ArticleSource)=>s.assumes.length===1;
export function revision(s:ArticleSource){
  return "composition.fg."+s.version+".x"+s.input+(explainsSquare(s)?".factors":"");
}
export function parseArticle(raw:string){
  const v=sourceFields(raw,fields);
  countFields(raw,fields.length);
  if(v["version"]!==1)throw new LayoutGap("version","Use version 1 of this composition.");
  const x=v["input"],skills:unknown=v["assumes"];
  if(typeof x!=="number"||!isInput(x))throw new LayoutGap("input","Choose a whole number from −4 to 5.");
  if(!Array.isArray(skills)||!skills.includes("arithmetic"))
    throw new LayoutGap("assumes","Both readings require signed arithmetic.");
  if(skills.length!==new Set(skills).size||skills.some(k=>k!=="arithmetic"&&k!=="squaring"))
    throw new LayoutGap("assumes","List arithmetic once. Add squaring only if the reader knows it.");
  return article(x,!skills.includes("squaring"));
}
export function fromAddress(url:URL,base=original){
  for(const k of ["x","square"])if(url.searchParams.getAll(k).length>1)
    throw new LayoutGap(k,"Include each setting only once.");
  const raw=url.searchParams.get("x")??String(base.input);
  const x=inputs.find(v=>raw===String(v));
  const mode=url.searchParams.get("square")??(explainsSquare(base)?"explain":"assume");
  if(x===undefined)throw new LayoutGap("input","Choose a whole number from −4 to 5.");
  if(mode!=="explain"&&mode!=="assume")throw new LayoutGap("square","Choose explain or assume.");
  return article(x,mode==="explain");
}
export function writeSource(url:URL,s:ArticleSource){
  url.searchParams.set("x",String(s.input));
  url.searchParams.set("square",explainsSquare(s)?"explain":"assume");
  return url;
}

export function links(s:ArticleSource){
  const x=s.input;
  return {
    code:"course.html?view=code&x="+x,
    order:"course.html?view=substitute&order=gf&x="+x,
    reading:revision(s)===revision(signedExample)?"signed.html#check":
      "passage.html?x="+x+"&square="+(explainsSquare(s)?"explain":"assume")+"#check"
  };
}

export function introduction(s:ArticleSource){
  const action=explainsSquare(s)?"multiplies that number by itself":"squares that number";
  return `Give <i>f</i> a number. It ${action}, then adds the original number back. The rule for <i>g</i> is simpler. It adds one.`;
}
export function squareReason(s:ArticleSource){
  if(!explainsSquare(s))return "";
  const {inner}=evaluateRow(s.input);
  const v=number(inner),base=inner<0?"("+v+")":v;
  const sign=inner<0?" Both factors are negative, so their product is positive.":"";
  return `<p class="meaning-of-square">To square ${v}, multiply it by itself. The two factors give
    ${base} × ${base} = ${number(inner*inner)}.${sign} The last ${v} stays outside the product.</p>`;
}

// A fresh problem uses the same functions and parameter range. An answer
// is never stored in a share link, prompt, data attribute or feedback hint.
export function practice(s:ArticleSource){
  const next=inputs[(inputs.indexOf(s.input)+1)%inputs.length]!;
  const {inner,result}=evaluateRow(next);
  const reversed=orders.gf.at(next).result;
  const task="Now try "+number(next)+" for x. What number goes into both places in f, and what does f return?";
  function grade(given:number,out:number){
    if(![given,out].every(Number.isSafeInteger))
      throw new LayoutGap("answer","Use a whole number in each box.");
    const expected="For x = "+number(next)+", g returns "+number(inner)+".";
    if(given!==inner)return {kind:"inner",go:"replace",feedback:
      expected+" Use that same value twice. "+(out===reversed?"Your result matches the other order.":"Start with the innermost function.")};
    const why=number(inner)+" squared is "+number(inner*inner)+". Adding "+number(inner)+" gives "+number(result)+".";
    if(out!==result)return {kind:"outer",go:"square",feedback:expected+" That input is right. "+why};
    return {kind:"correct",go:"check",feedback:"Correct. "+expected+" "+why};
  }
  return {task,next,grade};
}
export function question(s:ArticleSource){
  return `<h2>Try another input</h2><p>${practice(s).task}</p><div class="answer"></div>`;
}
