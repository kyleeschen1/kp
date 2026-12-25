import {actionLabels} from "./actions.ts";
import {button} from "../night/dom.ts";
import {explainScope} from "./scope.ts";
import {visits} from "./visits.ts";
import type {controls} from "./controls.ts";

type Menu=ReturnType<typeof controls>;

export function outline(root:HTMLElement,nav:Menu,change:()=>void,suspend:(trigger:HTMLElement)=>()=>void,input:()=>number){
  const article=document.querySelector<HTMLElement>("#example")!;
  const panel=nav.menu.querySelector(".choices")!;
  const params=new URL(location.href).searchParams;
  const first=document.createElement("div");
  first.innerHTML=`<ol class="topics"></ol>
    <label>Explanation <select id="detail"><option value="full">Full</option><option value="brief">Brief</option></select></label>
    <label>Reading mode <select id="motion"><option value="live">Illustrated</option><option value="paper">List</option></select></label>`;
  panel.prepend(first);
  const detail=first.querySelector<HTMLSelectElement>("#detail")!;
  const mode=first.querySelector<HTMLSelectElement>("#motion")!;
  const reduce=matchMedia("(prefers-reduced-motion: reduce)");
  mode.value=params.get("motion")==="paper"||reduce.matches?"paper":"live";
  detail.value=params.get("detail")==="brief"?"brief":"full";
  article.dataset["detail"]=detail.value;
  const fold=button(article,"",()=>setFold(!root.hasAttribute("data-fold")));
  fold.id="fold";
  fold.setAttribute("aria-controls","argument");
  document.querySelector("#question")!.append(" ",fold);
  function setFold(closed:boolean){
    root.toggleAttribute("data-fold",closed);
    fold.textContent=closed?"Show steps":"Hide steps";
    fold.setAttribute("aria-expanded",String(!closed));
    change();
  }
  const stack=visits(()=>{nav.pause();nav.drag.cancel();nav.menu.open=false;},suspend);
  const why=button(article,"Why?",()=>explainScope(stack,why,false,live(),input()));
  why.id="why";
  why.setAttribute("aria-label","Why does the square cover the sum?");
  root.querySelector("#square .cue")!.append(" ",why);
  actionLabels(root,first,()=>{nav.pause();nav.drag.cancel();if(live())change();});
  const toc=first.querySelector(".topics")!;
  for(const section of article.querySelectorAll<HTMLElement>("[data-topic]")){
    const li=document.createElement("li"),a=document.createElement("a");
    a.href="#"+section.id;
    a.textContent=section.dataset["topic"]!;
    a.onclick=event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      nav.menu.open=false;
      route(a.hash);
    };
    li.append(a);toc.append(li);
  }
  function route(hash:string){
    const id=hash.slice(1);
    const reason=id==="scope"||id==="power";
    const target=reason?document.getElementById("square"):document.getElementById(id);
    if(!target||!article.contains(target))return;
    nav.pause();
    if(target instanceof HTMLDetailsElement)target.open=true;
    if(root.contains(target)&&root.hasAttribute("data-fold"))setFold(false);
    const url=new URL(location.href);
    url.hash=hash;
    for(const name of ["at","hold","fold","edition"])url.searchParams.delete(name);
    history.replaceState(history.state,"",url);
    const summary=target instanceof HTMLDetailsElement?target.querySelector("summary"):null;
    if(!summary)target.tabIndex=-1;
    (summary??target).focus({preventScroll:true});
    if(live()&&root.contains(target))nav.open(new URL("#"+target.id,url));
    else target.scrollIntoView();
    if(reason)explainScope(stack,why,id==="power",live(),input());
  }
  detail.onchange=()=>{
    article.dataset["detail"]=detail.value;
    if(live())change();
  };
  mode.onchange=()=>change();
  reduce.addEventListener("change",()=>{mode.value=reduce.matches?"paper":"live";change();});
  const live=()=>mode.value==="live"&&!root.hasAttribute("data-fold");
  const id=location.hash.slice(1);
  const nested=id==="scope"||id==="power";
  const target=document.getElementById(id);
  if(target instanceof HTMLDetailsElement&&article.contains(target))target.open=true;
  const closed=params.get("fold")==="1"&&!nested&&!(target&&root.contains(target));
  root.toggleAttribute("data-fold",closed);
  fold.textContent=closed?"Show steps":"Hide steps";
  fold.setAttribute("aria-expanded",String(!closed));
  if(nested)window.addEventListener("load",()=>requestAnimationFrame(()=>route(location.hash)),{once:true});
  window.addEventListener("hashchange",()=>{
    const dest=document.getElementById(location.hash.slice(1));
    if(["#scope","#power","#comparisons"].includes(location.hash)||(dest&&root.contains(dest)&&root.hasAttribute("data-fold")))route(location.hash);
  });
  article.querySelector<HTMLAnchorElement>(".subject a")!.onclick=event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    event.preventDefault();route("#comparisons");
  };
  return {live,stack,mode,detail};
}
