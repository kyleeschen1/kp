import { notationView } from "./notation-view.ts";
import { checkReference,selectedRow,type Cell,type Reference } from "./reference.ts";
import "./reference.css";

function showCell(host:HTMLElement,cell:Cell){
  if(typeof cell==="string"){host.textContent=cell;return;}
  const math=notationView(host,cell.math);
  if(cell.note){
    const note=document.createElement("span");note.textContent=cell.note;note.className="note";
    host.append(note);
  }
  return math;
}
export type Selection={row:string;pin:string;column?:string};

// Only the active row feeds the explanatory surface. Pinning never copies
// its DOM or transfers its selection to a neighboring row.
export function referenceTable(host:HTMLElement,table:Reference,initial:Selection,
  change:(selection:Selection)=>void,practice?:(row:string)=>string){
  checkReference(table);
  let active=selectedRow(table,initial.row);
  if(initial.pin)selectedRow(table,initial.pin);
  const controller=new AbortController(),signal=controller.signal;
  host.innerHTML=`<div class="reference">
    <div class="controls columns">
      <label>Compare with <select class="pin"></select></label>
      <label class="narrow-column">Show <select aria-label="Reference column"></select></label>
      <span class="note">Select a row to see its reasoning.</span>
    </div>
    <div class="table-scroll" tabindex="0" role="region">
      <table><thead><tr><th scope="col">Case</th></tr></thead><tbody></tbody></table>
    </div>
    <section class="row-reading" id="row-explanation">
      <h2></h2><p class="claim"></p><div class="pairing contrast">
        <div><h3>A tempting conclusion</h3><p class="trap"></p></div>
        <div><h3>Check the assumption</h3><p class="reason"></p></div>
      </div>
      <p class="related"></p>
    </section>
  </div>`;
  const q=(s:string)=>host.querySelector<HTMLElement>(s)!;
  q(".table-scroll").setAttribute("aria-label",table.id+" comparisons");
  const pin=host.querySelector("select")!;
  pin.add(new Option("All rows",""));
  const column=host.querySelector<HTMLSelectElement>(".narrow-column select")!;
  for(const [i,text] of table.columns.entries()){
    column.add(new Option(text,String(i)));
    const header=document.createElement("th");header.scope="col";header.textContent=text;
    q("thead tr").append(header);
  }
  const rows=table.rows.map(item=>{
    pin.add(new Option(item.name,item.id));
    const tr=document.createElement("tr");tr.dataset["row"]=item.id;
    const title=document.createElement("th");title.scope="row";
    const b=document.createElement("button");b.textContent=item.name;
    b.addEventListener("click",()=>select(item.id),{signal});
    title.append(b);tr.append(title);
    const figures=item.cells.map(cell=>{
      const td=document.createElement("td");tr.append(td);
      td.className=typeof cell==="string"?"plain":"math-cell";
      return showCell(td,cell);
    });
    tr.addEventListener("click",e=>{
      if(e.target instanceof Element&&e.target.closest("td"))select(item.id);
    },{signal});
    q("tbody").append(tr);
    return {tr,item,b,figures};
  });
  pin.value=initial.pin;
  column.add(new Option("All columns","all"));
  column.value=initial.column??"0";
  if(!column.value)column.value="0";
  const selection=()=>({row:active.id,pin:pin.value,column:column.value});
  function showColumn(){
    for(const tr of host.querySelectorAll("tr")){
      for(const cell of tr.cells)cell.classList.toggle("wide-column",
        cell.cellIndex!==0&&column.value!=="all"&&cell.cellIndex!==column.selectedIndex+1);
    }
  }
  showColumn();
  column.addEventListener("change",()=>{showColumn();change(selection());},{signal});
  function update(){
    for(const {tr,item,b,figures} of rows){
      const selected=item.id===active.id;
      tr.hidden=!!pin.value&&pin.value!==active.id&&!selected&&item.id!==pin.value;
      tr.classList.toggle("active",selected);
      b.setAttribute("aria-pressed",String(selected));
      for(const f of figures)f?.focus(selected?item.recall.role:undefined);
    }
    q(".row-reading h2").textContent=active.name;
    q(".claim").textContent=active.claim;
    q(".trap").textContent=active.trap[0];
    q(".reason").textContent=active.trap[1];
    q(".related").replaceChildren();
    if(active.link){
      const a=document.createElement("a");a.textContent=active.link[0];a.href=active.link[1];
      q(".related").append(a);
    }
    if(practice){
      const link=document.createElement("a");
      link.className="practice-row";link.href=practice(active.id);
      link.textContent="Practice this row";
      q(".related").append(link);
    }
  }
  function focus(role:string){
    const selected=rows.find(row=>row.item===active)!;
    for(const f of selected.figures)f?.focus(role);
  }
  function select(id:string){
    const chosen=selectedRow(table,id);
    if(chosen===active)return;
    if(pin.value===chosen.id)pin.value=active.id;
    active=chosen;
    update();change(selection());
  }
  pin.addEventListener("change",()=>{update();change(selection());},{signal});
  update();
  return {select,selection,focus,dispose(){controller.abort();}};
}
