import {descriptions,inks,initial,read} from "./model.ts";

const form=document.querySelector("form")!;
const root=document.documentElement;
const inputs=form.querySelectorAll("input");
function apply(url:URL){
  const selection=read(url.searchParams);
  for(const [key,value] of Object.entries(selection)){
    root.dataset[key]=value;
    for(const input of inputs)if(input.name===key)input.checked=input.value===value;
  }
  root.style.setProperty("--ink",inks[selection.ink]);
  for(const plot of form.querySelectorAll(".plot"))plot.setAttribute("aria-label",descriptions[selection.detail]);
}
function restore(){apply(new URL(location.href));}
form.onchange=()=>{
  const url=new URL(location.href),data=new FormData(form);
  for(const [key,defaultValue] of Object.entries(initial)){
    const value=data.get(key);
    if(typeof value==="string"&&value!==defaultValue)url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  apply(url);
  history.replaceState(null,"",url);
};
addEventListener("pageshow",restore);
addEventListener("popstate",restore);
restore();
root.toggleAttribute("data-ready",true);
