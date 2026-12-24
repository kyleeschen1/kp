import { button } from "./dom.ts";
import { evaluate,extraction,verifyScope } from "./extraction.ts";
import { LayoutGap } from "../layout-values.ts";
import { timeline } from "./timeline.ts";
import "./syntax-to-code.css";

export function drawEdit(code:HTMLElement,start:ReturnType<typeof extraction>){
  const instances=start.tracks.map(({token,inserted,carried})=>{
    const span=document.createElement("span");
    span.textContent=token.text;
    span.dataset["occurrence"]=token.id;
    span.className=carried?"carried-code":token.id===start.binding.declaration||token.id===start.binding.reference?
      "bound-name":token.kind;
    if(inserted)span.dataset["new"]="true";
    code.append(span);
    return span;
  });
  return (plan:ReturnType<typeof extraction>,progress:number)=>{
    const poses=plan.sample(progress);
    for(const [i,node] of instances.entries()){
      const {x,y,reveal,id}=poses[i]!;
      if(node.dataset["occurrence"]!==id)throw new LayoutGap(id,"Rebind a changed source before positioning its words.");
      node.style.transform=`translate(${x}ch,${y*2.25}em)`;
      if(node.dataset["new"])node.style.clipPath="inset(0 "+((1-reveal)*100)+"% 0 0)";
    }
  };
}

export function mount(root:HTMLElement) {
  root.innerHTML=`<div class="panel extract">
    <div class="controls"><span>Line width</span><div id="wrap"></div><span>Indent</span><div id="indent"></div></div>
    <div class="program"><div class="measure"></div>
      <div class="source" role="img"><code aria-hidden="true"></code></div>
    </div>
    <div class="controls caption"><span class="note" id="width"></span>
      <span class="note">The moving expression</span><span class="note">New binding</span></div>
    <div class="scrub"></div>
    <div class="pairing line">
      <div><p class="eyebrow">Check the result</p>
        <div class="controls" id="prices"><span>Price</span></div>
        <p class="note">Quantity 3 · Shipping 5</p>
        <p id="cost"></p>
      </div>
      <div><p class="eyebrow">Would this edit still work?</p>
        <div id="scope" class="controls"></div><p id="why" class="note" role="status"></p>
      </div>
    </div>
    <details class="line"><summary>Read both snippets</summary>
      <p class="note">Only the two endpoints are programs. The frames in between illustrate an edit.</p>
      <pre></pre><pre></pre>
    </details></div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let indent:2|4=2,force=false,price=8,width=0;
  const source=at(".source"),code=at("code");
  const measure=at(".measure");
  const available=()=>Math.floor(10*source.getBoundingClientRect().width/measure.getBoundingClientRect().width);
  const start=extraction(48,indent);
  let plan=start;
  const edit=drawEdit(code,start);
  const modes=[false,true].map(compact=>button(at("#wrap"),compact?"24 columns":"Fit",()=>{
    force=compact;reset();
  }));
  const levels=([2,4] as const).map(n=>button(at("#indent"),n+" spaces",()=>{indent=n;reset();}));
  const prices=[8,12].map(v=>button(at("#prices"),String(v),()=>{price=v;amount();}));
  function amount(){
    const {subtotal,total,direct}=evaluate(price,3,5);
    at("#cost").textContent=price+" × 3 + 5 = "+direct+"\n"+subtotal+" + 5 = "+total;
    prices.forEach(b=>b.setAttribute("aria-pressed",String(b.textContent===String(price))));
  }
  function premise(caseId:number) {
    choices.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===caseId)));
    const why=at("#why");
    try{
      verifyScope(caseId===1?["subtotal"]:[],caseId!==2);
      why.textContent="Yes. These are plain number inputs. The new name refers to this product, evaluated once.";
    }catch(error){
      if(!(error instanceof LayoutGap))throw error;
      why.textContent=error.message+" The example above still uses plain numbers and a fresh name.";
    }
  }
  const choices=["As shown","Name taken","Getter"].map((s,i)=>button(at("#scope"),s,()=>premise(i)));
  function prepare(){
    width=available();
    const columns=force?Math.min(width,24):width;
    plan=extraction(columns,indent);
    at("#width").textContent=columns+" columns";
    modes.forEach((b,i)=>b.setAttribute("aria-pressed",String(force===(i===1))));
    levels.forEach((b,i)=>b.setAttribute("aria-pressed",String(indent===2*(1+i))));
    code.style.height=(plan.lines*2.25)+"em";
    const examples=root.querySelectorAll("pre");
    examples[0]!.textContent=plan.before.sourceText;
    examples[1]!.textContent=plan.after.sourceText;
  }
  function paint(p:number){
    edit(plan,p);
    const text=p===0?plan.before.sourceText:p===1?plan.after.sourceText:"Editing the code. Both snippets are available below.";
    if(source.getAttribute("aria-label")!==text)source.setAttribute("aria-label",text);
  }
  prepare();amount();premise(0);
  const player=timeline(at(".scrub"),{id:"extract",durationMs:5600,stops:["Original","Space","Lift","Bind"],
    label:"Extract the multiplication",paint,
    reading:b=>b===0?"A product and shipping make the total.":b<=1?"Open a line above the total.":
      b<=2?"Lift the multiplication. Leave the addition with the total.":
      "Declare subtotal above. Read it below."});
  function reset(){player.pause();prepare();paint(player.position());}
  let active=true;
  const observer=new ResizeObserver(()=>{
    if(active&&source.clientWidth>0&&available()!==width){prepare();paint(player.position());}
  });
  observer.observe(source);observer.observe(measure);
  return {pause:player.pause,dispose(){active=false;observer.disconnect();player.dispose();root.replaceChildren();}};
}
