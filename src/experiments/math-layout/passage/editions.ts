import {button,number} from "../night/dom.ts";
import {retainedInk} from "../course/piece-ink.ts";
import {LayoutGap} from "../layout-values.ts";
import {timeline} from "../night/timeline.ts";
import {construct} from "./construct.ts";
import {definition,inputs} from "./definition.ts";
import {functionCode,linkListing} from "./listing.ts";
import {checkText,sheet,sideBySide} from "./sheet.ts";
import {article,explainsSquare,fromAddress,introduction,links,parseArticle,revision,writeSource,type ArticleSource} from "./source.ts";
import {editing,exercise} from "./source-controls.ts";
import {carry,valueMotion,type ValueMotion} from "./value-motion.ts";
import type {Visits} from "./visits.ts";

function valueWalk(host:HTMLElement,s:ArticleSource,motion:ValueMotion,start:number){
  const call=functionCode(s.input);
  const law=host.querySelector<HTMLElement>(".instruction")!;
  const steps=[...host.querySelectorAll<HTMLElement>(".values span")];
  const plots=[...host.querySelectorAll<SVGPathElement>(".follow")];
  const highlight=linkListing(host,i=>{control.pause();control.seek(i/3);});
  const work=document.createElement("div");
  work.className="evaluating";
  const show=retainedInk(work,motion.plan,motion.proof.attention,"evaluate/");
  const runner=host.querySelector<HTMLElement>(".runner")!;
  let active=-1;
  function paint(p:number){
    const progress=3*p;
    const current=motion.at(p).active;
    const i=current.id==="power"||current.id==="factors"?2:Math.round(progress);
    show(p);
    if(work.dataset["operation"]!==current.id){
      work.dataset["operation"]=current.id;
      law.textContent=current.explain;
    }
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
    }
  }
  const control=timeline(runner,{
    id:"evaluate-"+revision(s),label:"Evaluate the composition",durationMs:motion.duration,intervalsMs:motion.intervals,
    initial:start,readQuery:false,stops:call.statements.map(s=>s.name),reading:b=>motion.at(b/3).active.reading,paint
  });
  const links=work.appendChild(document.createElement("div"));
  for(const stop of motion.stops)if(stop.id==="power"||stop.id==="factors")
    button(links,stop.name,()=>{control.pause();control.seek(stop.p);});
  runner.prepend(law,work);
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

export function editions(stack:Visits,onChange:(s:ArticleSource)=>void){
  const at=(s:string)=>document.querySelector<HTMLElement>(s)!;
  const panel=at("#check .trial-controls");
  const body=at("#check .trial-sheet");
  const url=new URL(location.href);
  const example=at("#example");
  const base=parseArticle(decodeURIComponent(example.dataset["source"]!));
  let source=base;
  let motion=valueMotion(source);
  let walk=valueWalk(body,source,motion,0);
  let proof=construct(at("#conditions"),source.input);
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
  const editor=editing(panel,at("#check .edit"),()=>source,apply);
  function open(paired:boolean,trigger:HTMLElement){
    const saved=walk.position();
    stack.enter(paired?"compare":"close-up",paired?"One example, two readings":"Follow one input","The article",trigger,content=>{
      content.className="reading-editions";
      content.innerHTML=sideBySide(source,paired);
      const child=valueWalk(content.querySelector(".close-up .trial-sheet")!,source,motion,saved);
      return ()=>child.dispose();
    });
  }
  function update(next:ArticleSource){
    if(revision(source)!==revision(next)){
      const fresh=valueMotion(next);
      const saved=carry(motion,fresh,walk.position());
      walk.dispose();proof.dispose();
      at("#example .intro").innerHTML=introduction(next);
      at(".check-intro").innerHTML=checkText(next);
      replace(body,sheet(next));
      at("#conditions").outerHTML=definition(next.input);
      proof=construct(at("#conditions"),next.input);
      motion=fresh;
      walk=valueWalk(body,next,motion,saved);
      source=next;
    }
    field.value=String(source.input);
    example.dataset["source"]=encodeURIComponent(JSON.stringify(source));
    example.dataset["revision"]=revision(source);
    const refs=links(source);
    at("#trace-code").setAttribute("href",refs.code);
    at("#example footer a").setAttribute("href",refs.order);
    exercise(at("#practice"),source);
    editor.show(source);
    onChange(source);
  }
  function apply(next:ArticleSource){
    update(next);
    note.textContent="";
    history.replaceState(history.state,"",writeSource(new URL(location.href),source));
  }
  field.onchange=()=>{
    const next=inputs.find(n=>String(n)===field.value);
    if(next===undefined){field.value=String(source.input);return;}
    apply(article(next,explainsSquare(source)));
  };
  let initial=base;
  try{initial=fromAddress(url,base);}catch(error){
    if(!(error instanceof LayoutGap))throw error;
    note.textContent=error.message+" The worked example still uses "+number(base.input)+".";
  }
  update(initial);
  const view=url.searchParams.get("edition");
  if(view==="compare"||view==="close")window.addEventListener("load",()=>requestAnimationFrame(()=>{
    if(!stack.keys().length)open(view==="compare",view==="compare"?compare:zoom);
  }),{once:true});
  function pause(){walk.pause();proof.pause();}
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pause();});
  return {pause};
}
