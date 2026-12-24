import {LayoutGap} from "../layout-values.ts";
import {timeline} from "../night/timeline.ts";
import {mathML} from "../face/reading.ts";
import {checkedGrid,times,names} from "../course/power-grid.ts";
import {powerPool,type Request,type Offset} from "./power-pool.ts";
import {powerBoard} from "./power-board.ts";
import "../course/pressure.css";

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="power-grid">
    <div class="controls">
      <label>Move <select id="scope"><option value="cell">One entry</option><option value="row">One row</option><option value="all">All 256</option></select></label>
      <label>Timing <select id="offset"><option value="together">Together</option><option value="row">By row</option>
        <option value="each">By cell</option></select></label>
      <label>Preparation <select id="mode"><option value="direct">Separate</option><option value="shared">Reuse</option></select></label>
    </div>
    <div id="time"></div>
    <div class="controls chosen"><p id="point"></p><p id="reason"></p><span class="accessible"></span></div>
    <div id="powers"></div>
    <p id="counts" class="note"></p>
    <div class="controls line">
      <label>Differentiate in <select id="variable"><option>x</option><option>y</option></select></label>
      <label>Face <select id="font"><option value="equation">KP Equation</option><option value="mono">KP Mono</option></select></label>
      <label>Between factors <select id="gap"><option value="0">Natural</option><option value="0.16666666666666666">Thin space</option>
        <option value="0.5">Half em</option></select></label>
      <button id="again">Rebuild</button><button id="cold">Forget layouts</button>
    </div>
    <p class="note lesson-note" id="what"></p>
    <p class="crosslink"><a href="?view=pressure&size=16&scope=all&at=320">Open the original table</a>
       · <a href="?view=use&at=320">Compare how the ink is drawn</a></p>
  </section>`;
  const q=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const input=(s:string)=>root.querySelector<HTMLSelectElement>("#"+s)!;
  const params=new URLSearchParams(location.search),size=16;
  for(const [id,defaultValue] of [["scope","all"],["offset","together"],["mode","shared"],["variable","x"],["font","equation"],["gap","0"]] as const){
    const field=input(id);field.value=params.get(id)??defaultValue;
    if(field.selectedIndex<0)throw new LayoutGap(id,"Choose one of the listed table controls.");
  }
  const host=q("#powers"),counts=q("#counts"),point=q("#point"),reason=q("#reason");
  const native=q(".accessible");
  const pool=powerPool();
  let offset:Offset="together",selected=17;
  let book:ReturnType<typeof pool.acquire>|undefined,model:ReturnType<typeof powerBoard>;
  let spoken=-1;
  const controller=new AbortController(),signal=controller.signal;
  function choose(focus=false){
    const next=input("offset").value;
    if(next!=="together"&&next!=="row"&&next!=="each")throw new LayoutGap("offset","Select a timing.");
    offset=next;
    const m=Math.floor(selected/size)+1,n=selected%size+2;
    const tile=model.configure(checkedGrid(size,input("scope").value,m,n));
    point.textContent=`m = ${m}, n = ${n}`;
    spoken=-1;
    if(focus)tile.button.focus();
  }
  function build(){
    const variable=input("variable").value,font=input("font").value,mode=input("mode").value;
    if((variable!=="x"&&variable!=="y")||(font!=="equation"&&font!=="mono")||(mode!=="shared"&&mode!=="direct"))
      throw new LayoutGap("table","Choose an available variable, font and strategy.");
    const prior=book?.spec;
    const revision=prior?prior.revision+Number(prior.variable!==variable):1;
    const spec:Request={size,font,variable,revision,gap:Number(input("gap").value)};
    const start=performance.now();
    const next=pool.acquire(spec,mode);
    const board=next.read(),ready=performance.now();
    model=powerBoard(host,board,size,mode);
    const end=performance.now();
    book?.release();book=next;
    const {marks,outlines,layouts,motions,parts}=board.counts;
    Object.assign(host.dataset,{marks,outlines,layouts,motions,parts,warm:next.warm,revision,
      prepare:ready-start,mount:end-ready,retained:pool.size()});
    const face=font==="mono"?"The measured Mono control uses the same script placement rules. ":"";
    q("#what").textContent=face+`Revision ${revision}. ${next.warm?"Reopened the prepared table.":"Prepared a fresh table."} ${marks} marks, ${outlines} outline lookups, ${layouts} layouts and ${motions} motion plans. ${(ready-start).toFixed(1)} ms to prepare and ${(end-ready).toFixed(1)} ms to mount, before paint.`;
    choose();
  }
  function paint(p:number){
    const sample=model.render(p,offset);
    if(!sample)return;
    const {active,samples,at,selected}=sample;
    const text=`${active} moving ${active===1?"entry":"entries"} · ${samples} ${samples===1?"sample":"samples"} at this moment. Select an entry or use the arrow keys.`;
    if(counts.textContent!==text)counts.textContent=text;
    counts.dataset["samples"]=String(samples);
    const beat=Math.floor(at*2+.5);
    if(beat!==spoken){
      const step=selected.cell.proof.steps[beat]!;
      reason.textContent=step.explain;
      native.innerHTML=mathML(step.notation);
      spoken=beat;
    }
  }
  build();
  const clock=timeline(q("#time"),{id:"reuse",stops:names,initial:.32,durationMs:times[0]!+times[1]!,intervalsMs:times,
    label:"Differentiate the chosen entries",paint,reading:b=>b===0?"Original product.":b===2?"Power reduced by one.":"Use the exponent as a coefficient."});
  function reset(){clock.pause();build();paint(clock.position());}
  function select(index:number,focus:boolean){clock.pause();selected=index;choose(focus);paint(clock.position());}
  for(const id of ["mode","font","gap","variable"])input(id).addEventListener("change",reset,{signal});
  for(const id of ["scope","offset"])input(id).addEventListener("change",()=>select(selected,false),{signal});
  q("#again").addEventListener("click",reset,{signal});
  q("#cold").addEventListener("click",()=>{pool.clear();reset();},{signal});
  host.addEventListener("click",e=>{
    if(e.target instanceof Element){
      const cell=e.target.closest<HTMLButtonElement>("button");
      if(cell)select(Number(cell.dataset["index"]),false);
    }
  },{signal});
  host.addEventListener("keydown",e=>{
    const delta=new Map([["ArrowUp",-size],["ArrowDown",size],["ArrowLeft",-1],["ArrowRight",1]]).get(e.key);
    if(!delta)return;
    e.preventDefault();
    const next=selected+delta;
    if(next>=0&&next<size**2&&(Math.abs(delta)>1||Math.floor(next/size)===Math.floor(selected/size)))select(next,true);
  },{signal});
  return {pause:clock.pause,dispose(){
    controller.abort();clock.dispose();book?.release();book=undefined;pool.clear();
  }};
}
