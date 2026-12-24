import { LayoutGap } from "../layout-values.ts";
import { number,svg } from "../night/dom.ts";
import { timeline } from "../night/timeline.ts";
import { drawBox,paintMark } from "../face/paint.ts";
import { linesTex } from "../face/aligned.ts";
import { calculation,cells,cellName,foldPose,intervals,motion,steps,type Choice,type Factor } from "./line-model.ts";
import "./lines.css";

type Frame=ReturnType<typeof motion>;
const index=(i:number)=>String.fromCharCode(8321+i);
const pose=({x,y,scale}:{x:number;y:number;scale:number})=>`translate(${x} ${y}) scale(${scale})`;

function factorView(host:HTMLElement,f:Factor,focus:string){
  host.replaceChildren();
  const {view,paths}=drawBox(host,f.box,f.side);
  const divider=svg(view,"path",{class:"divide","vector-effect":"non-scaling-stroke"});
  const tracks=f.blocks.map(block=>{
    const content=svg(view,"g",{"data-block":block.name});
    const label=svg(view,"g",{"data-title":block.name});
    const text=block.title.marks.map(m=>paintMark(label,m));
    const selected=block.ids.includes(focus);
    if(selected)text.forEach(p=>p.classList.add("chosen"));
    f.box.marks.forEach((mark,i)=>{
      const id=mark.roles.find(role=>block.ids.includes(role));
      if(!id)return;
      const path=paths[i]!;
      path.setAttribute("data-entry",id);
      path.classList.toggle("chosen",id===focus);
      content.append(path);
    });
    return (frame:Frame)=>{
      const amount=frame.fold[block.i]!;
      const action=foldPose(block.bounds,block.title,amount);
      for(const [group,placement] of [[content,action.content],[label,action.label]] as const){
        group.setAttribute("transform",pose(placement));
        group.setAttribute("visibility",placement.scale?"visible":"hidden");
      }
      return amount>=.5?block.name+", "+block.shape:block.ids.join(", ");
    };
  });
  return (frame:Frame)=>{
    const {width,rise,depth}=f.box;
    const d=f.side==="A"?`M${f.edge} ${-rise+.2}v${(rise+depth-.4)*frame.divide}`:
      `M.65 ${f.edge}h${(width-1.3)*frame.divide}`;
    divider.setAttribute("d",d);
    const groups=tracks.map(show=>show(frame));
    view.setAttribute("aria-label",f.side+" · "+groups.join(". "));
  };
}

function pickIndex(value:string|null,max:number,fallback:number){
  if(value===null)return fallback;
  if(!/^[1-9]$/.test(value)||Number(value)>max)throw new LayoutGap("selection","Choose an existing cell, term and split.");
  return Number(value)-1;
}

export function mount(root:HTMLElement){
  const params=new URLSearchParams(location.search);
  root.innerHTML=`<div class="line-study panel">
    <div class="controls">
      <label>Result <select id="cell"></select></label>
      <label>Follow <select id="term"></select></label>
      <label>Divide after <select id="cut"><option value="1">1</option><option value="2">2</option></select></label>
      <label><input type="checkbox" id="values"> Use values</label>
      <label><input type="checkbox" id="weight"> Set b₃₂ to 1</label>
    </div>
    <div class="matrices">
      <figure><figcaption>A · 2 × 3</figcaption><div id="first"></div></figure>
      <figure><figcaption>B · 3 × 3</figcaption><div id="second"></div></figure>
    </div>
    <div id="regroup"></div>
    <div class="pairing line">
      <div><h2 id="heading"></h2><div id="working" class="math-scroll"></div></div>
      <div class="readout"><h2 id="highlight"></h2><p id="which"></p><p id="why"></p><p id="result"></p>
        <p class="note">Choose any entry in A or B to follow its contribution. The vertical cut in A and horizontal cut in B have to agree.</p>
        <a id="here">Link to this step</a></div>
    </div>
  </div>`;
  const at=(q:string)=>root.querySelector<HTMLElement>(q)!;
  const select=(q:string)=>root.querySelector<HTMLSelectElement>(q)!;
  const cell=select("#cell"),term=select("#term"),cut=select("#cut");
  const values=root.querySelector<HTMLInputElement>("#values")!,weight=root.querySelector<HTMLInputElement>("#weight")!;
  const controller=new AbortController(),signal=controller.signal;
  cells.forEach((c,i)=>cell.add(new Option(cellName(c),String(i+1))));
  for(let k=1;k<=3;k++)term.add(new Option("Pair "+k,String(k)));
  cell.selectedIndex=pickIndex(params.get("cell"),cells.length,4);
  term.selectedIndex=pickIndex(params.get("k"),3,2);cut.selectedIndex=pickIndex(params.get("cut"),2,1);
  values.checked=params.get("values")==="1";weight.checked=params.get("weight")==="1";
  let show:(frame:Frame)=>void;
  function rebuild(){
    const c:Choice={cell:cells[cell.selectedIndex]!,k:term.selectedIndex,split:cut.value==="1"?1:2,
      numeric:values.checked,weight:weight.checked?1:0};
    const plan=calculation(c);
    const {chosen,group:g}=plan;
    const first="a"+index(c.cell.rowIndex)+index(c.k),second="b"+index(c.k)+index(c.cell.columnIndex);
    const A=factorView(at("#first"),plan.A,chosen.left.id);
    const B=factorView(at("#second"),plan.B,chosen.right.id);
    const working=at("#working");working.replaceChildren();
    const {paths}=drawBox(working,plan.alignment.box,linesTex(plan.rows));
    const roles=["term."+c.k,"named."+c.k,"partial."+g,"block."+g,c.cell.id];
    plan.alignment.box.marks.forEach((mark,i)=>{
      const k=mark.roles.find(role=>/^(term|named)\.\d$/.test(role));
      if(k)paths[i]!.setAttribute("data-pair",k.slice(-1));
      if(mark.roles.some(id=>roles.includes(id)))paths[i]!.classList.add("chosen");
    });
    const left=plan.A.blocks[g]!,right=plan.B.blocks[g]!;
    at("#heading").textContent="Compute "+cellName(c.cell);
    at("#which").textContent=`${first} × ${second} gives ${number(plan.left)} × ${number(plan.right)} = ${number(plan.term)}.`+
      (!plan.right?` With ${second} equal to zero, changing ${first} alone leaves this sum unchanged.`:"");
    at("#why").textContent=`${left.name} is ${left.shape}. ${right.name} is ${right.shape}. Their product contributes ${number(plan.subtotals[g]!)} at this position.`;
    at("#result").textContent=`Block totals · (${number(plan.subtotals[0]!)}) + (${number(plan.subtotals[1]!)}) = ${number(plan.result)}.`;
    show=frame=>{
      A(frame);B(frame);
      at("#highlight").textContent=frame.fold[g]!<.5?"Follow pair "+(c.k+1):`Inside ${left.name} ${right.name}`;
    };
  }
  function paint(p:number){
    show(motion(p));
    const state=new URLSearchParams({view:"lines",cell:cell.value,k:term.value,cut:cut.value,
      values:values.checked?"1":"0",weight:weight.checked?"1":"0",at:String(Math.round(1000*p))});
    at("#here").setAttribute("href","?"+state);
  }
  function choose(){clock.pause();rebuild();paint(clock.position());}
  rebuild();
  const clock=timeline(at("#regroup"),{id:"matrix.regroup",durationMs:intervals.reduce((a,b)=>a+b,0),
    stops:steps,intervalsMs:intervals,label:"Regroup the inner dimension",
    reading:b=>b<1?"Match one row with one column.":b<2?"Read the same split in both factors.":
      b<3?"Two block products have the same output shape.":b<4?"Open the second pair of blocks.":"Return to the same entries.",paint});
  for(const control of [cell,term,cut,weight,values])control.addEventListener("change",choose,{signal});
  root.addEventListener("click",event=>{
    if(!(event.target instanceof Element))return;
    const k=event.target.getAttribute("data-pair");
    if(k!==null){term.selectedIndex=Number(k);choose();return;}
    const entry=event.target.getAttribute("data-entry");
    if(!entry)return;
    const current=cells[cell.selectedIndex]!;
    for(const [i,c] of cells.entries())for(const pair of c.dot.pairs)
      if(pair.left.id===entry&&c.columnIndex===current.columnIndex||pair.right.id===entry&&c.rowIndex===current.rowIndex){
        cell.selectedIndex=i;term.selectedIndex=pair.index;choose();return;
      }
  },{signal});
  return {pause:clock.pause,dispose(){controller.abort();clock.dispose();}};
}
