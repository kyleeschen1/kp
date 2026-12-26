import {effects,pigments,selection} from "./model.ts";

const form=document.querySelector("form")!;
const inputs=form.querySelectorAll("input");
const root=document.documentElement;
const swatches=document.querySelectorAll<HTMLButtonElement>("[data-ink]");
function apply(params:URLSearchParams){
  const current=selection(params);
  root.dataset["state"]=current.state;
  root.dataset["field"]=current.field;
  if(current.ink){
    const [ink,wash]=pigments[current.ink];
    root.style.setProperty("--trial-ink",ink);
    root.style.setProperty("--trial-wash",wash);
  }else{
    root.style.removeProperty("--trial-ink");
    root.style.removeProperty("--trial-wash");
  }
  for(const button of swatches){
    const name=button.dataset["ink"];
    if(name)button.setAttribute("aria-pressed",String(name===current.ink));
    else button.disabled=!current.ink;
  }
  for(const name of effects)root.toggleAttribute("data-"+name,current.effects.includes(name));
  for(const input of inputs){
    input.checked=input.name==="state"?input.value===current.state:
      input.name==="field"?input.value===current.field:current.effects.some(e=>e===input.name);
  }
}
function restore(){apply(new URLSearchParams(location.search));}
form.onchange=()=>{
  const url=new URL(location.href);
  for(const input of inputs){
    if(input.checked)url.searchParams.set(input.name,input.value);
    else if(input.type==="checkbox")url.searchParams.delete(input.name);
  }
  commit(url);
};
function commit(url:URL){
  apply(url.searchParams);
  history.replaceState(null,"",url);
}
for(const button of swatches){
  button.disabled=false;
  button.onclick=()=>{
    const url=new URL(location.href),name=button.dataset["ink"];
    if(name&&url.searchParams.get("ink")!==name)url.searchParams.set("ink",name);
    else url.searchParams.delete("ink");
    commit(url);
  };
}
for(const item of document.querySelectorAll<HTMLElement>(".try"))item.hidden=false;
addEventListener("pageshow",restore);
addEventListener("popstate",restore);
restore();
form.hidden=false;
