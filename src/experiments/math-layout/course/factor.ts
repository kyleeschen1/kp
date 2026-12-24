import { LayoutGap } from "../layout-values.ts";
import { number } from "../night/dom.ts";
import { notationView } from "./notation-view.ts";
import { piecePlayer } from "./piece-player.ts";
import { factorStudy } from "./factor-math.ts";
import "./factor.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="factor">
    <div class="controls panel">
      <select aria-label="Numerator"><option value="shared">xa + xb</option><option value="missing">xa + b</option></select>
      <label>Check x = <select id="factor-value"></select></label>
      <span>a = 2 &nbsp; b = 3</span>
      <a id="save">Link to this step</a>
    </div>
    <div id="calculation"></div>
    <section class="lesson-note line"><h2>Where did the factor come from?</h2>
      <p id="lineage"></p><p><code id="lineage-source"></code></p>
      <p id="check" role="status"></p><p id="domain"></p>
    </section>
  </section>`;
  const q=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const choice=root.querySelector("select")!,value=root.querySelector<HTMLSelectElement>("#factor-value")!;
  const params=new URLSearchParams(location.search),controller=new AbortController(),signal=controller.signal;
  for(let x=-5;x<=5;x++)value.add(new Option(number(x),String(x)));
  choice.value=params.get("case")??"shared";value.value=params.get("x")??"2";
  let clock:ReturnType<typeof piecePlayer>|undefined;
  let position=0;
  function render(initial=false){
    clock?.dispose();clock=undefined;
    const example=choice.value;
    if((example!=="shared"&&example!=="missing")||!value.value)
      throw new LayoutGap("factor","Choose one numerator and an integer from −5 to 5.");
    const study=factorStudy(example,Number(value.value)),host=q("#calculation");
    host.replaceChildren();
    const save=(p:number)=>{
      const url=new URLSearchParams({view:"factor",case:example,x:value.value,at:String(Math.round(1000*p))});
      q("#save").setAttribute("href","?"+url);
    };
    const origins=study.origins.map(s=>s.term).join(" and ");
    q("#domain").textContent="Original domain · x ≠ 0";
    function trace(one:boolean){
      const sources=one&&study.kind==="play"?study.history.unit:study.origins;
      const code=q("#lineage-source");code.replaceChildren();
      let cursor=0;
      for(const {span} of sources){
        const m=document.createElement("mark");m.textContent=study.input.slice(span.start,span.end);
        code.append(study.input.slice(cursor,span.start),m);cursor=span.end;
      }
      code.append(study.input.slice(cursor));
      q("#lineage").textContent=one?"The 1 comes from the collected numerator factor and the divisor below it.":
        "The highlighted x appears in "+origins+(study.origins.length===2?". Both copies supply the common factor.":" only.");
    }
    trace(false);
    if(study.kind!=="play"){
      const figure=notationView(host,study.notation);
      figure.focus("factor.first");
      const reason=document.createElement("p");
      reason.className="lesson-note";reason.textContent=study.reason;host.append(reason);
      q("#check").textContent=study.kind==="undefined"?
        "a + b would be 5, but the original expression has no value at zero.":
        `At x = ${number(study.values.x)}, the quotient is ${number(study.actual,4)}. Dropping both x’s would give 5. `+
        (study.actual===study.proposed?`They agree by coincidence. At x = 2 the quotient is ${study.witness.actual}.`:"");
      save(0);return;
    }
    q("#check").textContent=`At x = ${number(study.values.x)}, the original quotient and the sum both give ${number(study.actual)}.`;
    let previous=false;
    clock=piecePlayer(host,study.proof,{...initial?{}:{initial:position},sample:p=>{
      position=p;
      if(previous!==(p>=.75)){previous=p>=.75;trace(previous);}
      save(p);
    }});
  }
  for(const field of [choice,value])field.addEventListener("change",()=>render(),{signal});
  render(true);
  return {pause(){clock?.pause();},dispose(){controller.abort();clock?.dispose();}};
}
