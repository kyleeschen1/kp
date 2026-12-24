import {timeline} from "../night/timeline.ts";
import {distributionMs} from "../lesson-time.ts";
import {flight,powers,variations} from "./optical-paint.ts";
import {audit,raster} from "./optical-audit.ts";
import "./optical.css";

function ranges(){
  return [
    ["Optical size","optical-size",0,200,0],
    ["Weight","design-weight",-5,8,0],
    ["Width","design-width",85,115,100],
    ["Slant","slant",-16,16,0]
  ].map(([label,id,min,max,value])=>`<label>${label} <input aria-label="${label}" id="${id}" type="range" min="${min}" max="${max}" value="${value}"><output for="${id}"></output></label>`).join("");
}
function inventory(host:HTMLElement,signal:AbortSignal){
  const {results,flagged}=audit();
  const count=results.filter(r=>r.ids.length===3).length;
  const matched=results.filter(r=>r.matches).length;
  host.querySelector(".report")!.textContent=`Of ${results.length} base drawings, ${count} have both smaller forms. Only ${matched} share a command sequence. We have matched the points by hand for x, o and 2.`;
  host.querySelector(".warnings")!.textContent=`The number of pieces or enclosed openings changed in ${flagged[0]} families at 9 px, ${flagged[1]} at 13.5 px, ${flagged[2]} at 18 px and ${flagged[3]} at 27 px. Choose a symbol to magnify its pixels.`;
  const body=host.querySelector("tbody")!;
  const previews=host.querySelector(".previews")!;
  let selected:HTMLButtonElement|undefined;
  for(const r of results.sort((a,b)=>Number(!!b.changes[0])-Number(!!a.changes[0]))){
    const tr=document.createElement("tr");
    const choice=tr.appendChild(document.createElement("td")).appendChild(document.createElement("button"));
    choice.type="button";choice.textContent=r.char+" · "+r.role;
    choice.setAttribute("aria-pressed","false");
    const show=()=>{
      selected?.setAttribute("aria-pressed","false");selected=choice;choice.setAttribute("aria-pressed","true");
      previews.replaceChildren();
      for(const [i,px] of [9,13.5,18,27].entries()){
        const figure=previews.appendChild(document.createElement("figure"));
        const canvas=figure.appendChild(document.createElement("canvas"));
        raster(canvas,r.drawing,px);canvas.style.width=(canvas.width*72/px)+"px";
        canvas.setAttribute("aria-hidden","true");
        figure.appendChild(document.createElement("figcaption")).textContent=`${r.char} at ${px} px · ${r.changes[i]||"no change counted"}`;
      }
    };
    choice.addEventListener("click",show,{signal});
    if(r.char==="x"&&r.mapped)show();
    for(const value of [r.drawing,r.advance.toFixed(3),r.mapped?"Registered":r.matches?
      "Same commands only":r.ids.length===1?"Single drawing":"Different commands",r.changes[0]||"No change counted"]){
      tr.appendChild(document.createElement("td")).textContent=value;
    }
    body.append(tr);
  }
}
export function mount(root:HTMLElement){
  root.innerHTML=`<section class="optical panel">
    <div class="pairing trial">
      <div><h2>Three sizes of x</h2><div class="powers"></div>
        <p>Keep the scale of each x fixed. The two small forms get wider, moving the last x to the right.</p></div>
      <div><h2>Bring down the 2</h2><div class="degree"></div>
        <p>Differentiate with respect to x, holding y constant. One copy comes down. The other stays to show 2 − 1.</p></div>
    </div>
    <div class="clock"></div>
    <section class="line">
      <h2>Draw the letters at the same scale</h2>
      <div class="pairing axes">
        <div class="drawings"></div>
        <form>${ranges()}<button type="button">Restore the body drawings</button></form>
      </div>
      <p class="note">Move from body to script to small script. The ticks measure advance width. Weight shifts the outlines in font units. Slant is the horizontal shift per unit of height.</p>
    </section>
    <details class="line audit">
      <summary>Check the whole alphabet at small sizes</summary>
      <p class="report"></p><p class="warnings"></p>
      <p class="note">Each row uses the smallest available drawing. Compare a 96 px reference with a half-size script in 18 and 27 px text at single and double density. This counts connected shapes at 50% coverage. The result depends on rasterization and alignment. Inspect the unthresholded pixels below before judging readability.</p>
      <div class="previews"></div>
      <div class="math-scroll" tabindex="0" role="region" aria-label="Family measurements"><table>
        <thead><tr><th>Symbol</th><th>Small drawing</th><th>Advance in em</th><th>Optical transition</th><th>9 px change</th></tr></thead>
        <tbody></tbody></table></div>
    </details>
    <p class="crosslink"><a href="?view=same-input&set=stress#stress-powers">Compare with KaTeX and MathJax</a> ·
      <a href="?view=pressure&size=4&scope=cell&m=2&n=2&at=500">Read the full power rule in the table</a></p>
  </section>`;
  const drawX=powers(root.querySelector(".powers")!),draw2=flight(root.querySelector(".degree")!);
  const clear=variations(root.querySelector(".axes")!);
  const details=root.querySelector<HTMLDetailsElement>(".audit")!;
  const controller=new AbortController();
  details.ontoggle=()=>{
    if(!details.open||details.querySelector("td"))return;
    inventory(details,controller.signal);
  };
  const timer=timeline(root.querySelector(".clock")!,{
    id:"optical.transfer",label:"Change the optical drawings",durationMs:distributionMs,
    stops:["Scaled letters","Optical forms"],initial:.64,reading:t=>t===0?"All three x’s start from the body drawing.":t===1?
      "The two smaller x’s use their own outlines. The coefficient is full size.":"Watch the spacing and the copied 2.",
    paint(p){drawX(p);draw2(p);}
  });
  return {pause:timer.pause,dispose(){timer.dispose();details.ontoggle=null;controller.abort();clear();}};
}
