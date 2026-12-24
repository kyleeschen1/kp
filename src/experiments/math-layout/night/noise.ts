import {button,number} from "./dom.ts";
import {counts,count,variance,contexts} from "./averaging.ts";
import {batchChart,label,varianceChart} from "./average-chart.ts";
import {timeline} from "./timeline.ts";
import "./noise.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel noise">
    <p class="math">Xᵢ = θ + B + εᵢ</p>
    <p class="note">The target θ is fixed. Each batch draws one shared error B and a separate error εᵢ per reading.
      These draws are mutually independent, all with mean zero. Their variances are 1 and 9 respectively.</p>
    <div class="pairing line"><figure></figure>
      <div><h3>Equal weights</h3>
        <p class="math">Var(mean) = 1 + 9/n</p>
        <table><thead><tr><th>n</th><th>Shared</th><th>Individual</th><th>Total</th></tr></thead><tbody></tbody></table>
        <div id="current"></div>
        <p class="note">At large counts the vertical gap becomes smaller than a pixel. Read its value above.</p>
      </div>
    </div>
    <div id="scrub"></div>
    <div class="line pairing">
      <div><h3>One possible batch</h3>
        <div id="offset" class="controls"></div>
        <p class="note" id="prefix"></p>
        <div id="samples"></div>
        <p class="note">Open dots show individual errors, equally likely to be +3 or −3. Filled dots include B, equally likely to be +1 or −1.</p>
      </div>
      <div><h3>When does the same rule apply?</h3>
        <div id="context" class="controls"></div>
        <p id="condition"></p>
        <p class="note" id="warning"></p>
        <details class="line"><summary>Why doesn’t the shared term shrink?</summary>
          <p>In the mean, n copies of B divided by n give B. The individual errors add n × 9 to the variance of the sum.
          Dividing the sum by n divides its variance by n². That leaves 9/n.</p>
          <p id="changed"></p>
          <p>When the correlations change, go back to <a href="?view=books&book=statistics&passage=twice">the full covariance calculation</a>.</p>
        </details>
      </div>
    </div>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let offset:1|-1=1;
  const plot=varianceChart(at("figure")),readings=batchChart(at("#samples"));
  const rows=counts.map((n,i)=>{
    const {shared,independent,total}=variance(n);
    const row=root.querySelector("tbody")!.insertRow();
    const item=button(row.insertCell(),label(n),()=>player.seek(i/(counts.length-1)));
    for(const v of [shared,independent,total])row.insertCell().textContent=number(v,4);
    return {row,item};
  });
  const pins=contexts.map((context,i)=>button(at("#context"),context.label,()=>select(i)));
  function select(i:number){
    pins.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    const {common,own}=contexts[i]!;
    at("#condition").textContent=common+" The separate part is "+own+".";
    at("#warning").textContent="The table transfers if the shared error enters equally, the separate errors are independent of one another and of B, and the variances and weights match. For the variance alone, zero pairwise covariances among the error sources suffice.";
  }
  select(0);
  const toggles=([1,-1] as const).map(v=>button(at("#offset"),v===1?"B = +1":"B = −1",()=>{
    player.pause();
    offset=v;
    paint(player.position());
  }));
  let previous="";
  function paint(p:number){
    const n=count(p);
    const key=n+"/"+offset;
    if(previous===key)return;
    previous=key;
    toggles.forEach((b,i)=>b.setAttribute("aria-pressed",String((i===0)===(offset===1))));
    rows.forEach(({row,item},i)=>{
      row.classList.toggle("selected",counts[i]===n);
      item.setAttribute("aria-pressed",String(counts[i]===n));
    });
    const {independent,total,fresh}=variance(n);
    const sign=offset===1?"+1":"−1";
    at("#prefix").textContent=(n>10?"First 10 of "+label(n):"Showing "+n)+" · Every individual error shifts by "+sign+".";
    at("#current").textContent="n = "+label(n)+"    ·    total "+number(total,6)+"    ·    gap "+number(independent,6);
    at("#changed").textContent="If every reading drew its own independent B, the variance at n = "+label(n)+
      " would be 10/n "+(Number(fresh.toFixed(6))===fresh?"= ":"≈ ")+number(fresh,6)+". Its limit would be zero.";
    plot(n);
    readings(n,offset);
  }
  const player=timeline(at("#scrub"),{id:"noise",durationMs:6800,label:"Number of measurements",
    stops:counts.map(label),initial:1/3,paint,reading:t=>t===3?"The remaining gap is 0.0009.":
      "Compare individual noise with the fixed contribution of 1."});
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
