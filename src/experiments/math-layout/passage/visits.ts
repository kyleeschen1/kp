import {button} from "../night/dom.ts";

// Each open reading retains its DOM, selection, scroll and own time. Returning
// only uncovers that reading. A child percentage cannot stand in for its parent.
export function visits(before:()=>void,suspend?:(trigger:HTMLElement)=>()=>void){
  const stack:{key:string;close:()=>void}[]=[];
  function enter(key:string,title:string,back:string,trigger:HTMLElement,
    fill:(body:HTMLElement)=>void|(()=>void)){
    before();
    const parent=trigger.closest("dialog");
    const top=parent?.scrollTop??0;
    const resume=stack.length===0?suspend?.(trigger):undefined;
    const dialog=document.createElement("dialog");
    dialog.className="closer";
    dialog.dataset["visit"]=key;
    const header=document.createElement("header");
    const heading=document.createElement("h2");
    heading.id="visit-"+stack.length;
    heading.textContent=title;
    dialog.setAttribute("aria-labelledby",heading.id);
    const body=document.createElement("div");
    const leave=()=>{
      if(stack.at(-1)?.close!==leave)return;
      stack.pop();
      dispose?.();
      dialog.close();
      dialog.remove();
      resume?.();
      if(trigger.isConnected)trigger.focus({preventScroll:true});
      if(parent)parent.scrollTop=top;
    };
    const backButton=button(header,"← "+back,leave);
    backButton.autofocus=true;
    dialog.append(header,heading,body);
    const dispose=fill(body);
    dialog.addEventListener("cancel",event=>{event.preventDefault();leave();});
    document.querySelector("#reading")!.append(dialog);
    stack.push({key,close:leave});
    dialog.showModal();
  }
  return {enter,keys:()=>stack.map(s=>s.key),leave:()=>stack.at(-1)?.close()};
}
export type Visits=ReturnType<typeof visits>;
