import { button } from "./dom.ts";
import { games, profiles, measures, reading, type Game, type Measure, type Outcome } from "./market-model.ts";

export function marketTable(table:HTMLTableElement, select:(game:Game)=>void, ready:(n:number)=>void) {
  const headings=table.createTHead().insertRow();
  const title=document.createElement("th");
  title.textContent="Walkthrough rows";
  title.scope="col";
  headings.append(title);
  const head=games.map(game=>{
    const cell=document.createElement("th");
    cell.scope="col";
    headings.append(cell);
    const choice=button(cell,profiles[game].name,()=>select(game));
    return {game,cell,choice};
  });
  const body=table.createTBody();
  const selected=(): Measure[] => rows.filter(r=>r.check.checked).map(r=>r.id);
  const rows=measures.map(([id,label])=>{
    const row=body.insertRow();
    const name=document.createElement("th");
    name.scope="row";
    const field=document.createElement("label"),check=document.createElement("input");
    check.type="checkbox";
    check.value=id;
    check.checked=id==="who"||id==="Q"||id==="P";
    field.append(check,label);
    name.append(field);
    row.append(name);
    row.dataset["measure"]=id;
    const cells=head.map(({game})=>{
      const node=row.insertCell();
      node.dataset["game"]=game;
      return node;
    });
    check.onchange=()=>ready(selected().length);
    return {row,id,check,cells};
  });
  function render(current:Game,values:Outcome[],walk:readonly Measure[]|undefined){
    const compare=current==="cournot"?"bertrand":current==="bertrand"?"cournot":
      current==="competition"?"monopoly":"competition";
    head.forEach(({game,cell,choice},i)=>{
      const active=game===current;
      choice.disabled=!!walk;
      choice.setAttribute("aria-pressed",String(active));
      for(const item of [cell,...rows.map(r=>r.cells[i]!)]) {
        item.classList.toggle("now",active);
        item.classList.toggle("beside",game===compare);
      }
    });
    for(const {row,cells,id,check} of rows) {
      check.disabled=!!walk;
      row.classList.toggle("chosen",!!walk?.includes(id));
      cells.forEach((cell,i)=>{
        const text=reading(values[i]!,id);
        if(cell.textContent!==text) cell.textContent=text;
      });
    }
  }
  return {selected,render,dispose(){
    for(const {choice} of head) choice.onclick=null;
    for(const {check} of rows) check.onchange=null;
  }};
}
