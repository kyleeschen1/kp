import "./actions.css";

// The two disclosures reuse the authored sentences, links and scope button.
// Their state travels with the other Reading options in a moment link.
export function actionLabels(root:HTMLElement,menu:HTMLElement,change:()=>void){
  const field=document.createElement("label");
  field.id="step-setting";
  field.innerHTML=`Steps <select id="steps">
    <option value="actions">Actions</option>
    <option value="explained">Explained</option>
    <option value="continuous">Continuous</option>
    <option value="contact">Original crossing</option>
    <option value="replace" hidden>First explained</option>
    <option value="square" hidden>Second explained</option>
  </select>`;
  menu.append(field);
  const steps=field.querySelector("select")!;
  const initial=new URL(location.href).searchParams.get("steps");
  if(initial&&Array.from(steps.options).some(o=>o.value===initial))steps.value=initial;
  const nodes=([["replace","Use twice"],["square","Substitute"]] as const).map(([id,label])=>{
    const cue=root.querySelector<HTMLElement>("#"+id+" .cue")!;
    const explanation=document.createElement("span");
    explanation.id=id+"-explanation";
    explanation.className="action-detail";
    explanation.append(...cue.childNodes);
    const action=document.createElement("button");
    action.className="action";
    action.type="button";
    action.textContent=label;
    action.setAttribute("aria-controls",explanation.id);
    cue.append(action,explanation);
    action.onclick=()=>{
      const other=nodes.find(n=>n.id!==id)!;
      const open=action.getAttribute("aria-expanded")==="true";
      const otherOpen=other.action.getAttribute("aria-expanded")==="true";
      steps.value=open?(otherOpen?other.id:"actions"):(otherOpen?"explained":id);
      update();
      change();
    };
    return {id,action};
  });
  function update(){
    root.dataset["steps"]=steps.value;
    for(const {id,action} of nodes)
      action.setAttribute("aria-expanded",String(steps.value==="explained"||steps.value===id));
  }
  steps.onchange=()=>{update();change();};
  update();
}
