import {button,number} from "./dom.ts";
import {compare,contrast,errors,offDiagonal,opening,readings,returnTo,visit,
  type Entry,type Section,type Visit} from "./cross-book.ts";
import "./books.css";

const headings={entry:"Read the matrix",parts:"Separate the terms",twice:"Explain the 2"};
const sub=(entry:Entry)=>entry==="12"?"₁₂":"₂₁";
const place=(entry:Entry)=>"row "+entry[0]+", column "+entry[1];
function describe(host:Element,label:string,style=""){
  const p=document.createElement("p");
  p.className=style;
  p.textContent=label;
  host.append(p);
}
function passage(panel:HTMLElement,v:Visit,go:(step:Section,entry:Entry)=>void){
  const book=readings[v.book],x=book.vector,m=book.symbol;
  const here=m+sub(v.entry);
  const title=document.createElement("h3");
  title.tabIndex=-1;
  title.textContent=headings[v.section];
  panel.replaceChildren(title);
  if(v.section==="entry"){
    describe(panel,book.form+"     ·     "+x+" = (2, 3)ᵀ","math");
    const grid=document.createElement("table");
    grid.setAttribute("aria-label",v.book==="algebra"?"Matrix A":"Covariance matrix in square millimetres");
    for(let i=0;i<2;i++){
      const row=grid.insertRow();
      for(const p of errors.pieces.slice(i*2,i*2+2)){
        const td=row.insertCell(),entry=p.key;
        if(entry==="12"||entry==="21"){
          const b=button(td,m+sub(entry)+" = "+p.entry,()=>go("entry",entry));
          b.setAttribute("aria-pressed",String(entry===v.entry));
          b.dataset["source"]=p.source;
        }else{
          const k=i===0?"₁":"₂";
          td.textContent=m+k+(v.book==="algebra"?k:"²")+" = "+p.entry;
        }
      }
    }
    panel.append(grid);
    describe(panel,here+" sits in "+place(v.entry)+". Its row supplies the left weight and its column supplies the right one.");
  }else{
    if(v.section==="twice"){
      describe(panel,v.book==="algebra"?"x₁²A₁₁ + 2x₁x₂A₁₂ + x₂²A₂₂":
        "w₁²σ₁² + 2w₁w₂σ₁₂ + w₂²σ₂²","math");
      const [first,cross,,last]=errors.pieces;
      describe(panel,first!.value+" + 2 × "+cross!.value+" + "+last!.value+" = "+errors.total+(v.book==="statistics"?" mm²":""),"math");
      describe(panel,"The 2 counts an ordered pair and its reverse. Symmetry lets us write both with "+m+"₁₂. Choose either contribution to unfold it.");
    }else{
      describe(panel,errors.pieces.map(p=>p.value).join(" + ")+" = "+errors.total,"math");
      describe(panel,"Each cell contributes once. Compare the first and last weights in these two products.");
    }
    const list=document.createElement("div");
    list.className="terms";
    panel.append(list);
    for(const key of offDiagonal){
      const p=errors.pieces.find(piece=>piece.key===key)!;
      const [l,r]=[...sub(key)];
      const text=x+l+" "+m+sub(key)+" "+x+r+" = "+p.factors.join(" × ")+" = "+p.value;
      const b=button(list,text,()=>go("parts",key));
      b.dataset["source"]=p.source;
      b.setAttribute("aria-pressed",String(v.entry===key));
    }
    describe(panel,"Following "+here+" · "+place(v.entry)+".","note");
    if(v.book==="statistics")describe(panel,"Covariance averages the product of the two deviations from their means. Switching their order leaves each product unchanged, so σ₁₂ = σ₂₁.","note");
  }
  return title;
}

function exercise(panel:HTMLElement){
  describe(panel,"Keep x = (2, 3)ᵀ. In A, replace the upper-right entry by 3 and the lower-left by −1. Does the same total prove that A is a covariance matrix?");
  const reveal=button(panel,"Check the two contributions",()=>{
    const [a,b]=contrast.pieces.slice(1,3);
    describe(panel,"The cross terms are "+a!.value+" and "+number(b!.value)+". Their sum is still "+
      (a!.value+b!.value)+", so the total is still "+contrast.total+
      ". But 3 and −1 differ. A covariance matrix must be symmetric. Doubling the upper-right contribution here would give "+(2*a!.value)+".");
    reveal.disabled=true;
  });
}
export function mount(root:HTMLElement){
  const start=opening(new URLSearchParams(location.search));
  root.innerHTML=`<section class="panel books"><div class="pairing">
    <div><div class="eyebrow" id="reading"></div>
      <div class="controls" id="sequence"></div><div id="excerpt"></div></div>
    <div><h3>One example, two vocabularies</h3>
      <p>The algebra book writes xᵀAx. Use weights w for x and covariance Σ for A. The statistics book asks for the variance of w₁X₁ + w₂X₂.</p>
      <p class="note" id="scope"></p>
      <div class="line" id="bridge"></div>
      <p class="note"><a id="address">Open this exact passage</a></p>
    </div>
    </div><div class="line" id="question"><h3>Can the same number mislead us?</h3></div>
    </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let ticket:ReturnType<typeof compare>|undefined;
  function show(v:Visit,focus=true){
    const book=readings[v.book];
    const go=(section:Section,entry:Entry)=>show(visit(v.book,section,entry));
    const jump=compare(v);
    at("#reading").textContent=book.title+" · "+(book.order.indexOf(v.section)+1)+" of 3";
    at("#scope").textContent=book.condition;
    const route=at("#sequence");
    route.replaceChildren();
    for(const key of book.order){
      const b=button(route,headings[key],()=>go(key,v.entry));
      b.setAttribute("aria-pressed",String(key===v.section));
    }
    const title=passage(at("#excerpt"),v,go);
    const bridge=at("#bridge");
    bridge.replaceChildren();
    const side=readings[jump.to.book].title;
    if(!ticket){
      const target=jump.to.section==="twice"?"Follow "+place(v.entry)+" to the 2":"Trace the 2 to "+place(v.entry);
      button(bridge,target+" in "+side,()=>{
        ticket=jump;
        show(jump.to);
      }).className="primary";
    }else{
      const back=returnTo(ticket);
      describe(bridge,"You arrived from "+readings[back.book].title+" at "+place(back.entry)+".","note");
      button(bridge,"Return to "+readings[back.book].title+" · "+place(back.entry),()=>{
        ticket=undefined;
        show(back);
        at("#excerpt button[aria-pressed=true]").focus();
      }).className="primary";
    }
    at("#address").setAttribute("href","?"+new URLSearchParams({view:"books",book:v.book,
      passage:v.section,cell:v.entry,rev:v.revision,edition:v.edition}));
    if(focus)title.focus();
  }
  show(start,false);
  exercise(at("#question"));
  return {dispose(){root.replaceChildren();}};
}
