import {button,number} from "./dom.ts";
import {bins,coefficient,sampleBin,signals,type Bin,type Complex} from "./four-sample.ts";
import {plotComplex} from "./spectrum-plot.ts";
import {timeline} from "./timeline.ts";
import "./spectrum.css";

function format({re,im}:Complex){
  const r=Number(re.toFixed(2)),i=Number(im.toFixed(2));
  const a=r||!i?number(r):"";
  return a+(i?((i<0?"−":r?"+":"")+(Math.abs(i)===1?"":Math.abs(i))+"i"):"");
}
function phase(b:Bin){
  if(b.phase===null)return "undefined at zero";
  return b.phase===0?"0":b.phase===Math.PI?"π":b.phase<0?"−π/2":"π/2";
}
const sub=(n:number)=>String.fromCharCode(8320+n);
const spectra=signals.map(signal=>bins.map(k=>coefficient(signal,k)));
const input=(values:readonly number[])=>"["+values.map(v=>number(v)).join(", ")+"]";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel spectrum">
    <div class="definition">
      <math display="block" aria-label="X k is the sum for n from zero to three of x n times e to the negative two pi i k n over four">
        <msub><mi>X</mi><mi>k</mi></msub><mo>=</mo><munderover><mo>∑</mo>
        <mrow><mi>n</mi><mo>=</mo><mn>0</mn></mrow><mn>3</mn></munderover>
        <msub><mi>x</mi><mi>n</mi></msub>
        <msup><mi>e</mi><mrow><mo>−</mo><mn>2</mn><mi>π</mi><mi>i</mi><mi>k</mi><mi>n</mi><mo>/</mo><mn>4</mn></mrow></msup>
      </math>
      <p class="note">Four samples · Clockwise rotation · No division by four after summing</p>
    </div>
    <div class="controls" id="signals"></div><div class="controls" id="bins"><span>Bin k</span></div>
    <div class="vectors"></div><div class="scrub"></div>
    <table><caption>Four contributions</caption>
      <thead><tr><th>n</th><th>Sample</th><th>Unit</th><th>Product</th><th>Sum</th></tr></thead><tbody></tbody>
    </table>
    <div class="line comparisons"><h3>What a magnitude spectrum leaves out</h3>
      <p class="note">B is A shifted one place to the right, wrapping at the end. Compare their magnitudes for each bin.</p>
      <div class="pins"></div>
      <p class="note" id="contrast"></p>
    </div>
    <details class="line"><summary>Reading n, k and the complex plane</summary>
      <p>The sample number n is the position in the input. The bin number k counts turns in four sample intervals. Converting a bin to hertz also requires the sample rate.</p>
      <p>The horizontal axis is real and the vertical axis is imaginary. The dashed circle has radius 1. In the sum, previous steps stay behind the current arrow. The table gives exact readings at each completed sample.</p>
    </details>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const views=(["unit","weighted","sum"] as const).map(k=>plotComplex(at(".vectors"),k));
  let index=0,k=1;
  const tabs=signals.map((s,i)=>button(at("#signals"),s.id+"   "+input(s.values),()=>{index=i;update();}));
  const choices=bins.map(bin=>button(at("#bins"),String(bin),()=>{k=bin;update();}));
  const rows=bins.map(n=>{
    const row=document.createElement("tr");
    row.innerHTML=`<th scope="row">${n}</th><td></td><td></td><td></td><td></td>`;
    at("tbody").append(row);
    return row;
  });
  const pins=spectra.slice(0,2).map(list=>{
    const card=document.createElement("div");
    card.innerHTML=`<strong>${list[0]!.signal.id}</strong><span>|X| = ${input(list.map(b=>b.magnitude))}</span><span></span>`;
    at(".pins").append(card);
    return card.querySelector<HTMLElement>("span:last-child")!;
  });
  let current=spectra[index]![k]!;
  function prepare(){
    current=spectra[index]![k]!;
    tabs.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index)));
    choices.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===k)));
    at("caption").textContent="Four contributions to X"+sub(k)+" for "+current.signal.id;
    current.steps.forEach(({id,n,value,unit,term,after})=>{
      const row=rows[n]!;
      row.dataset["contribution"]=id;
      const values=[number(value),format(unit),format(term),format(after)];
      row.querySelectorAll("td").forEach((cell,i)=>cell.textContent=values[i]!);
    });
    pins.forEach((label,i)=>{
      const b=spectra[i]![k]!;
      label.textContent="X"+sub(k)+" = "+format(b.sum)+"   ·   phase "+phase(b);
    });
    at("#contrast").textContent=k%2===1?
      "Same magnitude, different directions. The phase records a difference that the magnitudes miss.":
      "These two coefficients are zero. Try bin 1 or 3 to see the phase difference.";
  }
  prepare();
  function paint(p:number){
    const state=sampleBin(current,p);
    const {step,completed}=state;
    const exact=Number.isInteger(4*p);
    const value=(z:Complex)=>exact?" = "+format(z):" ≈ "+format(z);
    const label=exact&&p>0?number(step.value)+" × "+format(step.unit)+" = "+format(step.term):
      p===0?"Ready to multiply":state.turning?"Changing sample":"Product"+value(state.weighted);
    const labels=["Unit"+value(state.unit),label,p===1?
      "X"+sub(k)+" = "+format(current.sum)+",   |X"+sub(k)+"| = "+current.magnitude:
      "Sum"+value(state.sum)];
    views.forEach((render,i)=>render(current,state,labels[i]!));
    rows.forEach((r,i)=>{
      r.classList.toggle("active",i===step.n&&p>0);
      r.classList.toggle("past",i<completed);
    });
  }
  const player=timeline(at(".scrub"),{id:"spectrum",label:"Accumulate four complex products",
    stops:["Start","n = 0","n = 1","n = 2","n = 3"],initial:.75,durationMs:9200,paint,
    reading:b=>b===0?"Start with a sum of zero.":b===4?"Four products make one coefficient.":
      "Sample "+(Math.ceil(b)-1)+" of the chosen signal."});
  function update(){player.pause();prepare();paint(player.position());}
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
