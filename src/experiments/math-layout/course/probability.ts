import { LayoutGap } from "../layout-values.ts";
import { number,svg } from "../night/dom.ts";
import { distributions,laws,observation,type Distribution } from "./distributions.ts";
import { readTables,type Context } from "./reference-reader.ts";
import { selectedRow } from "./reference.ts";
import { contrast,designs,sampleA,sampleB } from "./sampling.ts";
import "./probability.css";

function plot(host:HTMLElement,law:Distribution){
  const fig=document.createElement("figure");
  host.append(fig);
  const title=document.createElement("h3");
  title.textContent=law.name+" · "+(law.kind==="mass"?"probability mass":"density");
  fig.append(title);
  const plane=svg(fig,"svg",{viewBox:"0 0 420 206",role:"img"});
  const px=(v:number)=>32+30*(v+2);
  const py=(v:number)=>166-v*140;
  svg(plane,"path",{class:"axes",d:"M20 166H402M92 13V174"});
  for(const x of [-2,0,3,6,10])svg(plane,"text",{x:px(x),y:191,"text-anchor":"middle"},number(x));
  for(const y of [.5,1]) {
    svg(plane,"text",{x:80,y:py(y)+4,"text-anchor":"end"},number(y));
    svg(plane,"path",{class:"axes",d:`M86 ${py(y)}h11`});
  }
  if(law.kind==="mass"){
    for(let x=0;x<=10;x++){
      if(!law.allows(x))continue;
      const y=py(law.value(x));
      svg(plane,"path",{class:"stick",d:`M${px(x)} 166V${y}`});
      svg(plane,"circle",{class:"atom",r:3,cx:px(x),cy:y});
    }
  }else{
    const xs=Array.from({length:241},(_,i)=>i/20-2).filter(law.allows);
    svg(plane,"path",{class:"curve",d:"M"+xs.map(x=>px(x)+" "+py(law.value(x))).join("L")});
  }
  const cursor=svg(plane,"path",{class:"cursor"}),dot=svg(plane,"circle",{class:"pick",r:5});
  const note=document.createElement("figcaption"),out=document.createElement("p"),score=document.createElement("p");
  note.append(out,score);
  fig.append(note);
  return (x:number)=>{
    const reading=observation(law.id,x);
    cursor.setAttribute("d",`M${px(x)} 15V166`);
    dot.setAttribute("visibility",reading.kind==="outside"?"hidden":"visible");
    if(reading.kind==="outside"){
      out.textContent=`${number(x)} is outside this model’s support.`;
      score.textContent="No observation to standardize. "+law.assume;
    }else{
      dot.setAttribute("cx",String(px(x)));dot.setAttribute("cy",String(py(reading.value)));
      out.textContent=law.kind==="mass"?`P(X = ${number(x)}) ≈ ${number(reading.value,6)}`:
        `Density ≈ ${number(reading.value,6)}. A single point has probability zero.`;
      score.textContent=reading.kind==="constant"?"All values are 3. The spread is zero and z is undefined.":
        `Mean ${law.mean}, standard deviation ≈ ${number(reading.sd,3)}. At ${number(x)}, z ≈ ${number(reading.z,3)}.`;
    }
    plane.setAttribute("aria-label",title.textContent+". "+out.textContent+" "+score.textContent);
  };
}

function scores({host,params,signal,save}:Context){
  host.innerHTML=`<h2>Could this model produce a reading of x?</h2>
    <div class="controls"><label for="x">x = <output></output></label>
      <input id="x" type="range" min="-2" max="10" step=".5"></div>
    <div class="pairing" id="laws"></div>
    <p class="note">Only the interval −2 to 10 is shown. Read the heights of individual sticks for counts and the area under the curve for continuous measurements. The two heights have different units.</p>
    <p>To find z, subtract the population mean and divide by the population standard deviation. The result counts standard deviations from the mean.</p>`;
  const el=host.querySelector("input")!,initial=Number(params.get("x")??"3.5");
  if(!Number.isInteger(2*initial)||initial< -2||initial>10)throw new LayoutGap("x","Choose a half step from −2 to 10.");
  el.value=String(initial);
  const drawings=host.querySelector<HTMLElement>("#laws")!;
  let plots:ReturnType<typeof plot>[]=[];
  function position(){
    const x=el.valueAsNumber;
    for(const update of plots)update(x);
    host.querySelector("output")!.textContent=number(x);
    save();
  }
  el.addEventListener("input",position,{signal});
  return {select(id:string,pin:string){
    drawings.replaceChildren();
    plots=(pin&&pin!==id?[id,pin]:[id]).map(k=>plot(drawings,laws.find(m=>m.id===k)!));
    position();
  },state:()=>({x:el.value})};
}

function sampling({host,params,signal,save}:Context){
  host.innerHTML=`<h2>Which units were sampled together?</h2>
    <p>Imagine three different studies with these same numbers. For B alone, the benchmark is 12. For two groups, the proposed mean difference is zero.</p>
    <div class="controls"><label>Hypothetical pairing
      <select id="pairing"><option value="same">Same order</option><option value="reverse">B reversed</option></select></label></div>
    <table class="sample"><caption>Two lists of readings</caption><tbody></tbody></table>
    <div class="pairing" id="tests"></div>
    <p class="note">These examples assume the sampling conditions in the selected rows. Match observations only when the study gives a real link. Reversing B describes a different possible study.</p>`;
  const order=host.querySelector("select")!;
  order.value=params.get("pairs")??"same";
  if(!order.value)throw new LayoutGap("pairs","Choose the original or reversed pairing.");
  const body=host.querySelector("tbody")!,tests=host.querySelector<HTMLElement>("#tests")!;
  let selected:string[]=[];
  function render(){
    const B=order.value==="same"?sampleB:[...sampleB].reverse();
    body.replaceChildren();
    function row(label:string,values:readonly number[]){
      const tr=body.insertRow(),th=document.createElement("th");
      th.scope="row";th.textContent=label;tr.append(th);
      for(const v of values)tr.insertCell().textContent=number(v);
    }
    row("A",sampleA);row("B",B);
    if(selected.includes("paired"))row("B − A",contrast("paired",sampleA,B).units);
    tests.replaceChildren(...selected.map(id=>{
      const r=contrast(id,sampleA,B);
      const section=document.createElement("div"),name=document.createElement("h3");
      section.dataset["test"]=id;
      name.textContent=selectedRow(designs,id).name;section.append(name);
      for(const text of [r.details,
        `Difference ${number(r.difference)}, standard error ≈ ${number(r.se,3)}.`,
        `t ≈ ${number(r.t,3)} · ${number(r.df,2)} degrees of freedom${id==="welch"?" (approximate)":""}.`]){
        const p=document.createElement("p");p.textContent=text;section.append(p);
      }
      return section;
    }));
    save();
  }
  order.addEventListener("change",render,{signal});
  return {select(id:string,pin:string){selected=pin&&pin!==id?[id,pin]:[id];render();},state:()=>({pairs:order.value})};
}

export function mount(root:HTMLElement){
  return readTables(root,"probability",[
    {label:"Distributions",table:distributions,start:"binomial",study:scores,
      note:"Compare particular models with the parameters shown. Pin a second row and move x to try the same reading in both."},
    {label:"Sampling designs",table:designs,start:"paired",study:sampling,
      note:"Choose from how the data were gathered. The same difference of two units can lead to three different standard errors."}
  ]);
}
