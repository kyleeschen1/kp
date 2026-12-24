import { number } from "../night/dom.ts";
import { calculusTable } from "./calculus-table.ts";
import { exp,frac,row } from "./catalog.ts";
import { backward,forward,match } from "./chain-example.ts";
import { notationView } from "./notation-view.ts";
import { piecePlayer } from "./piece-player.ts";
import { ask } from "./prediction-panel.ts";
import { selectedRow,practiceUrl } from "./reference.ts";
import { prediction,stageName,type Sequence } from "./substitution-source.ts";

function verify(host:HTMLElement,plan:Sequence,signal:AbortSignal){
  const m=match(plan.factor);
  const proof=backward(plan.factor,plan.symbol);
  const check=document.createElement("div");
  check.className="verification";
  check.innerHTML=`<div class="pairing"><section><h3>To integrate</h3><div id="original"></div></section>
    <section><h3>After substitution</h3><div id="result"></div></section></div>
    <p id="identity"></p>
    <div class="controls"><label for="value">At x = <output></output></label>
      <input id="value" type="range" min="-2" max="2" step=".05" value="0"></div>
    <p id="values"></p><p class="note">The chain rule explains the identity. Trying values illustrates individual cases.</p>`;
  host.append(check);
  const q=(id:string)=>check.querySelector<HTMLElement>("#"+id)!;
  notationView(q("original"),proof.steps[0]!.notation);
  notationView(q("result"),proof.steps.at(-1)!.notation).focus("remaining");
  q("identity").textContent=m.rest?"The sine gives 2x cos(x² + 1). We still need J, an antiderivative of cos(x² + 1), to account for the extra cosine.":
    m.scale===1?"The chain rule restores the whole factor 2x. Differentiating the constant C gives zero.":
    "The half multiplies the inner derivative 2x to recover the factor x. The constant C contributes zero.";
  const input=check.querySelector("input")!;
  const update=()=>{
    const x=input.valueAsNumber;
    check.querySelector("output")!.textContent=number(x);
    q("values").textContent=`Integrand ≈ ${number(m.integrand(x),4)}. Derivative of the sine term ≈ ${number(m.recovered(x),4)}. `+
      (m.rest?"Derivative of J ≈ "+number(m.remainder(x),4)+". Together they recover the integrand.":"The values agree.");
  };
  input.addEventListener("input",update,{signal});update();
}

export function readSubstitution(host:HTMLElement,plan:Sequence){
  const controller=new AbortController(),signal=controller.signal;
  host.innerHTML=`<section class="sub-reader">
    <div class="controls pages"></div>
    <section class="line">
      <p class="note" id="which"></p><h2 tabindex="-1"></h2>
      <p id="premise"></p><div id="step-body"></div>
      <div class="controls foot"><button id="advance">Continue</button>
        <a id="rule">Review the rule</a><a id="drill">Try a related question</a></div>
    </section>
  </section>`;
  const q=(s:string)=>host.querySelector<HTMLElement>(s)!;
  const advance=q("#advance"),body=q("#step-body");
  const buttons=plan.steps.map((step,i)=>{
    const button=document.createElement("button");
    button.dataset["step"]=step;
    button.textContent=String(i+1);
    button.title=stageName(step);
    button.setAttribute("aria-label","Step "+(i+1)+". "+button.title);
    button.addEventListener("click",()=>show(i),{signal});
    q(".pages").append(button);return button;
  });
  let clear:()=>void=()=>{},pause:()=>void=()=>{},index=0;
  const next=()=>{show(index+1);q("h2").focus();};
  advance.addEventListener("click",next,{signal});
  function show(i:number){
    clear();index=i;
    const id=plan.steps[i]!,m=match(plan.factor);
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    q("#which").textContent=`Step ${i+1} of ${buttons.length}`;
    q("h2").textContent=stageName(id);
    body.replaceChildren();
    const step=new AbortController();
    let stop:()=>void=()=>{};pause=()=>{};
    clear=()=>{stop();step.abort();};
    const basic=id==="power"||id==="sine";
    const key=basic?id:"chain",reverse=!basic&&id!=="chain";
    const rule=selectedRow(calculusTable(),key);
    q("#rule").setAttribute("href",`?view=rules&row=${key}&factor=${m.id}&direction=${reverse?"reverse":"forward"}#row-explanation`);
    q("#drill").setAttribute("href",practiceUrl("rules",key,reverse)+"&mode=fresh");
    advance.hidden=id==="predict"||i===plan.steps.length-1;
    q("#premise").textContent="";
    if(basic){
      q("#premise").textContent=rule.claim;
      const input=id==="power"?row(exp("x"),"+1"):row({fn:"sin"},"x");
      const result=id==="power"?"2x":row({fn:"cos"},"x");
      notationView(body,row(frac("d","dx"),{parentheses:input},"=",result));
    }else if(id==="chain"||id==="substitute"){
      q("#premise").textContent=id==="chain"?rule.claim:
        `Use ${plan.symbol} for the inside. Follow ${m.label} and the differential.`+
        (m.rest?" Let J stand for an antiderivative of the leftover cosine.":"");
      const player=piecePlayer(body,id==="chain"?forward:backward(m.id,plan.symbol),
        {initial:id==="chain"?0:plan.at/1000});
      stop=player.dispose;pause=player.pause;
    }else if(id==="predict"){
      notationView(body,backward(m.id,plan.symbol).steps[0]!.notation);
      const panel=document.createElement("div");
      body.append(panel);
      const predictionView=ask(panel,prediction(plan),m.label.length,()=>{},next);
      predictionView.more.textContent=plan.steps[index+1]==="substitute"?"See the substitution":"Continue";
      stop=predictionView.dispose;
    }else verify(body,plan,step.signal);
  }
  show(0);
  return {pause:()=>pause(),dispose(){clear();controller.abort();}};
}
