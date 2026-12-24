import {MatrixProductGap} from "../../../math/matrix-product.ts";
import {tiles} from "../night/blocks.ts";
import {fold,stops,sub} from "../night/block-model.ts";
import {button,number} from "../night/dom.ts";
import {timeline} from "../night/timeline.ts";
import {stack} from "./matrix-stack.ts";
import {choose,initial,matrices,readMatrix,type Focus} from "./matrix-model.ts";
import "./matrix.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="matrix-views">
    <div class="controls edits"></div>
    <div class="permanent-matrices"></div>
    <p class="effect" role="status"></p>
    <div class="pairing line">
      <div><h3 class="cell"></h3>
        <div class="terms controls"></div><p class="active-pair"></p><p class="total"></p>
        <div class="controls cuts line"></div><p class="error note" role="status"></p>
        <div class="partition"><div class="inputs"><figure><figcaption>A</figcaption></figure>
          <figure><figcaption>B</figcaption></figure></div></div>
        <p class="partition-note note"></p>
      </div>
      <div><h3>Three layers, one for each k</h3>
        <p class="note">Each plane multiplies column k of A by row k of B. The dotted line adds through the stack to reach one entry of C.</p>
        <div class="stack"></div>
        <label class="controls">Turn <input aria-label="Turn the product stack" type="range" min="0" max="1000" value="860"></label>
      </div>
    </div>
    <div class="scrub"></div>
    <p class="crosslink"><a href="?view=lines">Open the full block calculation</a> · <a href="night.html?view=matrix-impact">Try smaller changes to a₂₃</a></p>
  </div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let active=initial,cut=2,edit:0|1=1,weight:0|1=0;
  let model=readMatrix(active,cut,cut,edit,weight);
  const angle=root.querySelector<HTMLInputElement>(".stack + label input")!;
  const rotate=stack(at(".stack"),({i,k,j})=>focus({i,k,j}));
  const input=button(at(".edits"),"",()=>{edit=edit?0:1;refresh(true);});
  const partner=button(at(".edits"),"",()=>{weight=weight?0:1;refresh(true);});
  button(at(".edits"),"Outside the row",()=>focus({...initial,i:0}));
  button(at(".edits"),"Zero weight",()=>{weight=0;active=initial;refresh(true);});
  const grids=matrices.flatMap(({name,matrix},side)=>{
    if(side)at(".permanent-matrices").append(side===1?"×":"=");
    const figure=at(".permanent-matrices").appendChild(document.createElement("figure"));
    figure.appendChild(document.createElement("figcaption")).textContent=name;
    const grid=figure.appendChild(document.createElement("div"));
    grid.setAttribute("role","group");
    grid.setAttribute("aria-label","Matrix "+name);
    return matrix.rows.flatMap((row,i)=>row.map((entry,j)=>{
      const node=button(grid,"",()=>focus(choose(name,i,j,active)));
      node.dataset["entry"]=entry.id;
      return {entry,node,name,i,j};
    }));
  });
  const terms=[0,1,2].map(k=>button(at(".terms"),"",()=>focus({...active,k})));
  const cuts=[1,2].map(split=>button(at(".cuts"),"Split after "+split,()=>{
    cut=split;at(".error").textContent="";refresh(true);
  }));
  button(at(".cuts"),"Mismatch",()=>{
    player.pause();
    try{readMatrix(active,cut,3-cut,edit,weight);}
    catch(e){if(!(e instanceof MatrixProductGap))throw e;at(".error").textContent=e.message;}
  });
  let left:ReturnType<typeof tiles>,right:ReturnType<typeof tiles>;
  function focus(next:Focus){active=next;refresh(false);}
  function refresh(rebuild:boolean){
    player.pause();
    prepare(rebuild);
    paint(player.position());
  }
  function prepare(rebuild:boolean){
    model=readMatrix(active,cut,cut,edit,weight);
    const {value,cell,pair,name,c,effect,partials,block}=model;
    if(rebuild){
      const a=at(".inputs figure"),b=at(".inputs figure:last-child");
      for(const host of [a,b])host.querySelector("svg")?.remove();
      left=tiles(a,"A",model.partitions,value);
      right=tiles(b,"B",model.partitions,value);
    }
    input.textContent=edit?"Reset a₂₃ to 1":"Raise a₂₃ to 3";
    partner.textContent=weight?"Set b₃₂ to 0":"Set b₃₂ to 1";
    for(const {entry,node,name,i,j} of grids){
      const picked=entry===pair.left||entry===pair.right||entry===cell.result;
      node.classList.toggle("context",cell.row.entries.includes(entry)||cell.column.entries.includes(entry));
      node.setAttribute("aria-pressed",String(picked));
      node.textContent=number(value(entry));
      node.setAttribute("aria-label",`${name} row ${i+1} column ${j+1}, value ${node.textContent}`);
    }
    at(".effect").dataset["role"]=effect.role;
    at(".effect").textContent=`${model.explain} ${c} goes from ${number(effect.start)} to ${number(effect.end)}. Change = ${number(effect.delta)}.`;
    at(".cell").textContent=`${c} · row ${active.i+1} of A and column ${active.j+1} of B`;
    terms.forEach((node,k)=>{
      node.textContent=model.productText[k]+" = "+number(model.values[k]!);
      node.dataset["product"]=cell.dot.pairs[k]!.product.id;
      node.setAttribute("aria-pressed",String(active.k===k));
    });
    at(".active-pair").textContent=`Term ${active.k+1} · ${name} lies in A${sub(block)}B${sub(block)}.`;
    at(".total").textContent=`${c} = (${number(partials[0]!.sum)}) + (${number(partials[1]!.sum)}) = ${number(model.sum)}`;
    cuts.forEach((b,i)=>b.setAttribute("aria-pressed",String(i+1===cut)));
    at(".partition-note").textContent=`${cut} column${cut===1?"":"s"} of A meet${cut===1?"s":""} ${cut} row${cut===1?"":"s"} of B in the first block product. Both partial products are 2 × 3.`;
    rotate(model,angle.valueAsNumber/1000);
  }
  function paint(p:number){
    const shape=fold(p);
    left(shape,model.pair.left);right(shape,model.pair.right);
  }
  prepare(true);
  angle.oninput=()=>rotate(model,angle.valueAsNumber/1000);
  const player=timeline(at(".scrub"),{id:"product-views",durationMs:9000,stops,initial:.6,
    label:"Regroup these factors",reading:b=>b===0||b===5?"Numeric entries":b<1.5?"Group the rows.":b<2.5?"Group the columns.":
      "Follow the pair into compatible blocks.",paint});
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
