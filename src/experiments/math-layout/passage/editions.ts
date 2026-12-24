import {button,number} from "../night/dom.ts";
import {splitMs} from "../lesson-time.ts";
import {timeline} from "../night/timeline.ts";
import {construct} from "./construct.ts";
import {definition,initialInput,inputs,type TestInput} from "./definition.ts";
import {functionCode,linkListing} from "./listing.ts";
import {checkText,editionId,sheet,sideBySide} from "./sheet.ts";
import type {Visits} from "./visits.ts";

export function valueWalk(host:HTMLElement,x:TestInput,start:number){
  const call=functionCode(x);
  const law=host.querySelector<HTMLElement>(".instruction")!;
  const steps=[...host.querySelectorAll<HTMLElement>(".values span")];
  const plots=[...host.querySelectorAll<SVGPathElement>(".follow")];
  const highlight=linkListing(host,i=>{control.pause();control.seek(i/3);});
  let active=-1;
  function paint(p:number){
    const progress=3*p;
    const i=Math.round(progress);
    // Graph guides follow evaluation. Squaring alone is an intermediate
    // calculation, not another point on the graph of f.
    plots[0]!.setAttribute("stroke-dashoffset",String(Math.max(0,1-progress)));
    plots[1]!.setAttribute("stroke-dashoffset",String(Math.min(1,3-progress)));
    if(active!==i){
      const line=call.statements[i]!;
      active=i;
      host.dataset["step"]=line.id;
      highlight(i);
      for(const [k,step] of steps.entries())step.toggleAttribute("data-active",i===k);
      law.textContent=line.reason;
    }
  }
  const control=timeline(host.querySelector<HTMLElement>(".runner")!,{
    id:"evaluate-"+editionId(x),label:"Evaluate the composition",durationMs:3*splitMs,initial:start,readQuery:false,
    stops:call.statements.map(s=>s.name),reading:b=>call.statements[Math.round(b)]!.value,paint
  });
  return control;
}

function replace(host:HTMLElement,html:string){
  const template=document.createElement("template");
  template.innerHTML=html;
  const fresh=template.content.firstElementChild!;
  // The JavaScript text is identical at every x. Updating an input cannot
  // invalidate a selection, clipboard gesture or caret in this listing.
  for(const selector of [".numerical",".pair-graphs",".caption",".values"]){
    host.querySelector(selector)!.replaceWith(fresh.querySelector(selector)!);
  }
  host.dataset["revision"]=fresh.getAttribute("data-revision")!;
}

export function editions(stack:Visits,onChange:(x:TestInput)=>void){
  const at=(s:string)=>document.querySelector<HTMLElement>(s)!;
  const panel=at("#check .trial-controls");
  const body=at("#check .trial-sheet");
  const url=new URL(location.href);
  let x:TestInput=initialInput;
  let walk=valueWalk(body,x,0);
  let proof=construct(at("#conditions"),x);
  const select=panel.appendChild(document.createElement("label"));
  select.append("Input x ");
  const field=select.appendChild(document.createElement("select"));
  field.id="argument-value";
  field.setAttribute("aria-label","Input x");
  for(const value of inputs)field.add(new Option(number(value),String(value)));
  const zoom=button(panel,"Close-up",()=>open(false,zoom));
  const compare=button(panel,"Compare with paper",()=>open(true,compare));
  const note=panel.appendChild(document.createElement("span"));
  note.setAttribute("role","status");
  const article=at("#example");
  function open(paired:boolean,trigger:HTMLElement){
    const saved=walk.position();
    stack.enter(paired?"compare":"close-up",paired?"One example, two readings":"Follow one input","The article",trigger,content=>{
      content.className="reading-editions";
      content.innerHTML=sideBySide(x,paired);
      const child=valueWalk(content.querySelector(".close-up .trial-sheet")!,x,saved);
      return ()=>child.dispose();
    });
  }
  function update(next:TestInput){
    if(x!==next){
      const saved=walk.position();
      walk.dispose();proof.dispose();
      at(".check-intro").innerHTML=checkText(next);
      replace(body,sheet(next));
      at("#conditions").outerHTML=definition(next);
      proof=construct(at("#conditions"),next);
      walk=valueWalk(body,next,saved);
      x=next;
    }
    field.value=String(x);
    article.dataset["revision"]=editionId(x);
    at("#trace-code").setAttribute("href","course.html?view=code&x="+x);
    at("#example footer a").setAttribute("href","course.html?view=substitute&order=gf&x="+x);
    onChange(x);
  }
  field.onchange=()=>{
    const next=inputs.find(n=>String(n)===field.value);
    if(next===undefined){field.value=String(x);return;}
    update(next);
    note.textContent="";
    const address=new URL(location.href);
    address.searchParams.set("x",String(x));
    history.replaceState(history.state,"",address);
  };
  const raw=url.searchParams.get("x");
  const requested=inputs.find(v=>raw===String(v));
  if(raw!==null&&requested===undefined)note.textContent="Choose a whole number from −4 to 5. The worked example still uses 2.";
  update(requested??initialInput);
  const view=url.searchParams.get("edition");
  if(view==="compare"||view==="close")window.addEventListener("load",()=>requestAnimationFrame(()=>{
    if(!stack.keys().length)open(view==="compare",view==="compare"?compare:zoom);
  }),{once:true});
  function pause(){walk.pause();proof.pause();}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  return {pause};
}
