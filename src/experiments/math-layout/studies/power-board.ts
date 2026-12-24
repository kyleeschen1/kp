import {bindPoses,glyphStrings} from "../course/piece-ink.ts";
import {participates,type Grid} from "../course/power-grid.ts";
import {svg} from "../night/dom.ts";
import {frameBatch,localTime,type Board,type Cell,type Mode,type Offset} from "./power-pool.ts";
import type {Poses} from "./shared-proof.ts";

function tile(row:HTMLTableRowElement,cell:Cell,index:number){
  const {m,n}=cell.spot;
  const button=row.insertCell().appendChild(document.createElement("button"));
  button.type="button";
  button.dataset["index"]=String(index);
  const {width,rise,depth}=cell.geometry;
  const view=svg(button,"svg",{viewBox:`${-width/2} ${-rise} ${width} ${rise+depth}`,"aria-hidden":"true"});
  view.style.width=width+"em";
  const paint=bindPoses(cell.marks,(key,{mark,part})=>{
    const path=svg(view,"path",{d:cell.drawings.get(key)!,fill:"currentColor","data-address":cell.proof.id+"/"+key,
      "data-part":part,"data-symbol":mark.symbol});
    if(cell.proof.attention.includes(part))path.setAttribute("color","var(--accent)");
    return path;
  });
  let spoken=-1,last:number|undefined;
  function display(frame:Poses,t:number,strings?:ReturnType<typeof glyphStrings>){
    if(t===last)return;
    paint(frame,strings);
    last=t;
    const i=Math.floor(2*t+.5);
    if(i===spoken)return;
    button.setAttribute("aria-label",`Row ${m}, column n = ${n}. ${cell.proof.steps[i]!.reading}`);
    spoken=i;
  }
  return {index,button,cell,display,position:()=>last};
}

type Tile=ReturnType<typeof tile>;

export function powerBoard(host:HTMLElement,board:Board,size:number,mode:Mode){
  const table=document.createElement("table");
  table.setAttribute("aria-label","Differentiate a product of powers. Row exponent m is held fixed.");
  const top=table.createTHead().insertRow();
  function heading(tr:HTMLTableRowElement,text:string,scope:"col"|"row"){
    const th=document.createElement("th");th.scope=scope;th.textContent=text;tr.append(th);
  }
  heading(top,"m, n","col");
  for(let j=0;j<size;j++)heading(top,String(j+2),"col");
  const body=table.createTBody();
  const tiles:Tile[]=[];
  for(let i=0;i<size;i++){
    const row=body.insertRow();heading(row,String(i+1),"row");
    for(let j=0;j<size;j++){
      const index=i*size+j;
      tiles.push(tile(row,board.cells[index]!,index));
    }
  }
  host.replaceChildren(table);
  let active:Tile[]=[],selected:Tile;
  let previous:number|undefined,stagger:Offset|undefined;
  const display=(entry:Tile,poses:Poses,t:number)=>entry.display(poses,t);
  function configure(grid:Grid){
    active=[];
    previous=undefined;
    selected=tiles[(grid.chosen.m-1)*size+grid.chosen.n-2]!;
    const parked=[];
    for(const item of tiles){
      const moving=participates(grid,item.cell.spot);
      item.button.classList.toggle("moves",moving);
      item.button.tabIndex=item===selected?0:-1;
      item.button.setAttribute("aria-pressed",String(item===selected));
      if(moving)active.push(item);else if(item.position()!==0)parked.push(item);
    }
    frameBatch(parked,0,size,"together",display);
    return selected;
  }
  function render(t:number,offset:Offset){
    if(t===previous&&offset===stagger)return;
    let samples=0;
    if(mode==="shared"&&active.length>1&&(offset!=="each"||t===0||t===1)){
      const strings=glyphStrings();
      samples=frameBatch(active,t,size,offset,(item,frame,time)=>item.display(frame,time,strings));
    }else for(const item of active){
      const time=localTime(t,item.index,size,offset);
      item.display(item.cell.geometry.motion.sample(time),time);
      samples++;
    }
    previous=t;stagger=offset;
    return {samples,active:active.length,selected,at:selected.position()!};
  }
  return {configure,render};
}
