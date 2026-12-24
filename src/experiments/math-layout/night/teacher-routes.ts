import {button} from "./dom.ts";
import {compose,solution,type Method} from "./mechanics-routes.ts";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel">
    <div class="controls" id="methods"></div>
    <div class="pairing line">
      <div id="lesson"><p class="eyebrow">In the first three seconds</p><div></div>
        <p class="line"><a></a></p></div>
      <div>
        <h2 id="bridge"></h2><p id="explain"></p>
        <div class="line" id="exercise"><p class="eyebrow">Try it without hints</p>
          <p id="question"></p><div class="line"></div><p id="mark" aria-live="polite"></p>
        </div>
      </div>
    </div>
    <details id="audit" class="line"><summary>Teacher notes · What changed in this route?</summary>
      <div class="pairing line">
        <div><h3>Before the lesson</h3><p id="assumed"></p><p id="allowed"></p>
          <p class="line" id="given"></p></div>
        <div><h3>Independent work</h3><p id="assess"></p><p id="defer"></p>
          <p class="line note">Keep the marking guide closed until the learner commits to a prediction.
          The linked plot also offers the other method. This selection sets its opening view.</p></div>
      </div>
      <h3 class="line">What the teacher supplies</h3><div class="steps"></div>
    </details>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let method:Method="areas";
  const methods=(["areas","integrate"] as const).map(m=>button(at("#methods"),
    m==="areas"?"Without calculus":"With calculus",()=>{method=m;render();}));
  const reveal=button(at("#exercise div"),"Check my reasoning",()=>{
    at("#mark").textContent=solution(compose(method).check.id).text;
    reveal.disabled=true;
  });
  function render(){
    methods.forEach((b,i)=>b.setAttribute("aria-pressed",String((i===1)===(method==="integrate"))));
    const packet=compose(method);
    const body=at("#lesson div"),steps=at(".steps");
    body.replaceChildren();steps.replaceChildren();
    for(const [i,r] of packet.readings.entries()){
      const crumb=document.createElement("p");
      crumb.textContent=r.provenance+" · "+r.title+" — Uses "+r.needs.join(", ")+
        (r.teaches.length?". Introduces "+r.teaches.join(", ")+".":".");
      steps.append(crumb);
      if(i===packet.readings.length-1){
        at("#bridge").textContent=r.title;
        at("#explain").textContent=r.text;
      }else{
        const title=document.createElement("h3"),text=document.createElement("p");
        title.className="line";
        title.textContent=(i+1)+". "+r.title;
        text.textContent=r.text;
        body.append(title,text);
      }
    }
    at("#lesson a").setAttribute("href",packet.demo);
    at("#lesson a").textContent="Replay the two pushes with "+(method==="areas"?"rectangles":"integrals")+" →";
    at("#question").textContent=packet.check.text;
    at("#mark").textContent="";
    reveal.disabled=false;
    at("#assumed").textContent="Assume "+packet.assumed.join(", ")+".";
    at("#allowed").textContent="Allow "+packet.permitted.toLowerCase()+".";
    at("#given").textContent=method==="areas"?
      "Supply the steady-force rule. No limits or antiderivatives are needed. Monotonicity is given in the new problem.":
      "Supply the momentum law. Assume that students can use the fundamental theorem of calculus on each interval. Deriving the law is outside this lesson.";
    at("#assess").textContent="Assess "+packet.check.assesses.join(", ")+".";
    at("#defer").textContent="Defer "+packet.deferred.join(", ")+".";
  }
  render();
  return {dispose(){root.replaceChildren();}};
}
