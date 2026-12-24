import {button} from "./dom.ts";
import {accounts,clues,compare,files,pair,history,type Clue,type History} from "./market-histories.ts";
import "./market-inverse.css";

function explanation(h:History){
  const a=h.before.input,b=h.after.input;
  const first=a.kind==="ceiling"?
    `At the cap of ${a.cap}, buyers want ${a.demand-a.cap} units. Sellers supply ${h.before.sold}.`:
    "Initially buyers and sellers agree at 12 − Q = Q.";
  const second=b.kind==="monopoly"?"Now 12 − 2Q = Q. Read price from demand.":
    b.kind==="tax"?`Now 12 − Q = Q + ${b.tax}. The seller keeps ${h.after.net}.`:
    `Now ${b.demand} − Q = Q${b.cost?" + "+b.cost:""}.`;
  return `${first} ${second} This predicts sales of ${pair(h,"sold")} and a buyer price of ${pair(h,"price")}.`;
}

const observations=["sold","net","shortage","cost","conduct"] as const;
export function mount(root:HTMLElement){
  root.innerHTML=`<div class="histories">
    <section class="panel">
      <div class="controls" id="files"><span class="eyebrow">Record</span></div>
      <div class="pairing line">
        <div><p class="eyebrow">Buyer price · before and after</p><h2 id="prices"></h2>
          <p id="prompt">Which accounts would you expect sales alone to separate?</p>
          <p class="note">Each letter starts a new two-period record for a single good. The price is all you know at first.</p></div>
        <div><p class="eyebrow">Request one observation at a time</p><div id="clues" class="controls"></div>
          <p class="note">Select an observation again to hide it.</p></div>
      </div>
      <div id="known" class="controls" aria-live="polite"></div>
    </section>
    <div class="line"><h2 id="fits" aria-live="polite"></h2>
      <p class="note">Compare these five possible accounts. Other histories, including simultaneous changes, could fit the same evidence.</p>
    </div>
    <div id="accounts"></div>
    <details class="line"><summary>What can the numbers establish?</summary>
      <p>Use market quantity Q. Demand starts at P = 12 − Q except in the rationed market, where it is 16 − Q.
        Marginal cost begins at Q. With price takers, sellers offer the quantity at which price equals marginal cost.
        Each account changes one condition. All prices and quantities use the same units.</p>
      <p>With a single shift and competitive clearing, sales can separate stronger demand from higher costs.
        A price cap changes which trades go through. A tax separates buyer and seller prices.
        A change in conduct requires a rule for how firms choose.</p>
      <a href="?view=market&at=0">Explore the games with a different cost assumption →</a>
      <p class="note">That comparison uses constant marginal cost and a different demand intercept.</p>
    </details>
    <section class="line" id="holdout"><h3>Try a different pair of records</h3>
      <p>Buyer price rose from 9 to 12, sales fell from 9 to 6 and the seller kept the entire price.
        Suppose demand stayed at P = 18 − Q. Can these facts distinguish rising costs from a single seller taking control?
        Name a measurement that could.</p>
      <details><summary>Check the two accounts</summary><p></p></details>
    </section>
  </div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const seen=new Set<Clue>();
  let file=0;
  const records=files.map((_,i)=>button(at("#files"),"ABCDE".charAt(i),()=>{
    file=i;seen.clear();render();
  }));
  const controls=observations.map(c=>button(at("#clues"),clues[c],()=>{
    if(seen.has(c))seen.delete(c);else seen.add(c);
    render();
  }));
  const cards=compare(file,seen).rows.map(({prediction})=>{
    const content=accounts[prediction.account];
    const row=document.createElement("details");
    row.innerHTML=`<summary><span></span><span></span><span></span></summary><p></p><p class="note"></p>`;
    const [name,rule,status]=row.querySelectorAll("span");
    name!.textContent=content.label;
    rule!.textContent=content.rule;
    row.querySelector("p")!.textContent=content.story;
    row.querySelector(".note")!.textContent=explanation(prediction);
    at("#accounts").append(row);
    return {row,status:status!};
  });
  function render(){
    records.forEach((b,i)=>b.setAttribute("aria-pressed",String(file===i)));
    controls.forEach((b,i)=>b.setAttribute("aria-pressed",String(seen.has(observations[i]!))));
    const {actual,rows,compatible}=compare(file,seen);
    at("#prices").textContent=pair(actual,"price");
    const known=at("#known");
    known.replaceChildren();
    for(const field of seen){
      const value=document.createElement("p");
      value.textContent=clues[field]+" · "+pair(actual,field);
      known.append(value);
    }
    at("#fits").textContent=compatible.length===1?"One of these five fits":compatible.length+" of these five fit";
    rows.forEach(({prediction,conflict},i)=>{
      const {row,status}=cards[i]!;
      row.dataset["fits"]=String(!conflict);
      status.textContent=conflict?
        `Expected ${conflict==="price"?"price":clues[conflict].toLowerCase()} ${pair(prediction,conflict)}`:"Fits the record";
    });
  }
  const cost=history("cost",9),monopoly=history("conduct",9);
  at("#holdout details p").textContent=`Both histories fit. Compare marginal cost at the old output of 9. A shift to MC = Q + 6 gives ${pair(cost,"cost")}. With unchanged MC = Q it remains ${monopoly.after.cost}. Here the single seller solves 18 − 2Q = Q, giving Q = 6 as well.`;
  render();
  return {dispose(){root.replaceChildren();}};
}
