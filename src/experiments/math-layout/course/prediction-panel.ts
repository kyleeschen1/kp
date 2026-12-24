import { choices,type Contrast } from "./prediction.ts";
import "./prediction.css";

// Keep every hint, rationale and key out of the reading until a student
// commits. Switching examples discards the draft and unmounts its evidence.
export function ask(host:HTMLElement,item:Contrast,variant:number,
  reveal:(right:boolean)=>void,transfer:()=>void){
  const question=choices(item,variant);
  const controller=new AbortController(),signal=controller.signal;
  host.className="predict";
  host.innerHTML=`<p class="purpose note"></p>
    <form><fieldset><legend></legend></fieldset>
      <button class="primary check-answer" disabled>Check prediction</button></form>
    <div class="feedback" role="status"></div>
    <button class="transfer" hidden>Try a different release</button>`;
  const form=host.querySelector("form")!,field=form.querySelector("fieldset")!;
  const submit=form.querySelector("button")!;
  const feedback=host.querySelector<HTMLElement>(".feedback")!;
  const more=host.querySelector<HTMLButtonElement>(".transfer")!;
  host.querySelector(".purpose")!.textContent=item.tests;
  field.querySelector("legend")!.textContent=item.question;
  const inputs=question.labels.map((text,i)=>{
    const line=document.createElement("label"),input=document.createElement("input");
    input.type="radio";input.name="prediction";input.value=String(i);
    line.append(input,text);field.append(line);
    return input;
  });
  field.addEventListener("change",()=>{submit.disabled=!inputs.some(input=>input.checked);},{signal});
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if(submit.disabled)return;
    const result=question.grade(inputs.findIndex(input=>input.checked));
    field.disabled=true;submit.disabled=true;submit.hidden=true;
    feedback.dataset["result"]=result.right?"right":"revisit";
    const verdict=document.createElement("h3"),why=document.createElement("p");
    verdict.textContent=(result.right?"Correct · ":"Check again · ")+result.answer;
    why.textContent=result.explanation;
    feedback.append(verdict,why);
    if(!result.right){
      const reason=document.createElement("p");reason.textContent=result.reason;feedback.append(reason);
    }
    more.hidden=false;
    reveal(result.right);
    more.focus({preventScroll:true});
  },{signal});
  more.addEventListener("click",transfer,{signal});
  return {dispose(){controller.abort();},focus(){inputs[0]?.focus();},more};
}
