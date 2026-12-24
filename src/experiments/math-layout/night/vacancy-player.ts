import { draw } from "../ink.ts";
import { LayoutGap } from "../layout.ts";
import { cellsIn,kpPositions,lengths,prepareTable,tableFrame,views,type Cell,type Point,
  type Positions,type Prepared,type Size,type View } from "./vacancy-model.ts";

type Engine="kp"|"grid";
const px=(n:number)=>n+"px";
const translate=(x:number,y:number)=>`translate(${px(x)},${px(y)})`;

function cssGrid(cells:Cell[],view:View,size:Size) {
  const grid=document.createElement("div");
  grid.className="grid-endpoint";
  grid.style.gap=px(size.leading)+" "+px(size.gutter);
  grid.style.top=px(size.top);
  const slots=new Map(cellsIn(cells,view).map(({id,box,track,line,alignment})=>{
    const cell=document.createElement("div"),anchor=document.createElement("span");
    cell.style.gridArea=(line+1)+" / "+(track+1);
    cell.style.justifySelf=alignment;
    // A zero-strut line with an inline box exposes the same intrinsic
    // baseline to Grid as the mathematical box exposes to KP.
    anchor.style.width=px(size.em*box.width);
    anchor.style.height=px(size.em*(box.rise+box.depth));
    anchor.style.verticalAlign=px(-size.em*box.depth);
    cell.append(anchor);
    grid.append(cell);
    return [id,anchor];
  }));
  return {grid,slots};
}

function cssPlan(host:HTMLElement,cells:Cell[],size:Size) {
  const sheets=views.map(view=>({view,...cssGrid(cells,view,size)}));
  host.replaceChildren(...sheets.map(v=>v.grid));
  // One write batch, then all first, intermediate and last reads. The
  // last grid stays in flow as the CSS origin for every inverse transform.
  let reads=1;
  const origin=host.getBoundingClientRect();
  const layouts=new Map(sheets.map(({view,slots})=>{
    const positions=new Map<string,Point>();
    for (const [id,slot] of slots) {
      const rect=slot.getBoundingClientRect();
      reads++;
      positions.set(id,{x:rect.x-origin.x,y:rect.y-origin.y});
    }
    return [view,positions];
  }));
  const last=sheets.find(t=>t.view==="transpose")!;
  for(const sheet of sheets) if (sheet!==last) sheet.grid.remove();
  return {at:(view:View)=>layouts.get(view)!,slots:last.slots,reads};
}

function kpPlan(host:HTMLElement,cells:Cell[],size:Size) {
  const placements=new Map(views.map(view=>[view,kpPositions(cells,view,size)]));
  const at=(view:View):Positions=>placements.get(view)!;
  const slots=new Map(cells.map(cell=>{
    const home=at("transpose").get(cell.id)!;
    const slot=document.createElement("span");
    slot.style.position="absolute";
    slot.style.left=px(home.x); slot.style.top=px(home.y);
    return [cell.id,slot];
  }));
  host.replaceChildren(...slots.values());
  return {at,slots,reads:0};
}

export function vacancyPlayer(stage:HTMLElement,cells:Cell[],engine:Engine){
  const layer=document.createElement("div"),carried=document.createElement("div"),slot=document.createElement("div");
  layer.className="homes";
  carried.className="carried";
  slot.className="reserved";
  stage.append(slot,layer,carried);
  const nodes=cells.map(cell=>{
    const node=draw(cell.box);
    node.dataset["cell"]=cell.id;
    node.dataset["row"]=String(cell.row);
    node.setAttribute("overflow","visible");
    return node;
  });
  let prepared:Prepared;
  let previous:ReturnType<typeof tableFrame>|undefined;
  let homes:HTMLElement[];
  let resets=0,reads=0;
  function prepare(width:number) {
    previous=undefined;
    const start=performance.now();
    const size=lengths(width);
    stage.style.height=px(size.height);
    const shape=(engine==="kp"?kpPlan:cssPlan)(layer,cells,size);
    reads+=shape.reads;
    prepared=prepareTable(cells,size,{original:shape.at("original"),insert:shape.at("insert"),
      closed:shape.at("closed"),transpose:shape.at("transpose")});
    slot.style.top=px(prepared.slot.top);
    slot.style.height=px(prepared.slot.height);
    homes=prepared.tracks.map(({cell},i)=>{
      const node=nodes[i]!, anchor=shape.slots.get(cell.id);
      if(!anchor)throw new LayoutGap(cell.id,"Missing final table slot.");
      node.style.width=px(size.em*cell.box.width);
      node.style.height=px(size.em*(cell.box.rise+cell.box.depth));
      node.dataset["baseline"]=String(size.em*cell.box.rise);
      anchor.append(node);
      return anchor;
    });
    const ms=performance.now()-start;
    stage.dataset["reads"]=String(reads);
    stage.dataset["preparations"]=String(++resets);
    stage.dataset["setupMs"]=String(ms);
    return {width,reads,ms,resets};
  }
  function paint(p:number){
    const sample=tableFrame(prepared,p);
    for (const [i,pose] of sample.poses.entries()){
      // CSSOM rounds transform strings. Compare the actual inputs before serialization.
      const prior=previous?.poses[i];
      if(prior && prior.x===pose.x && prior.y===pose.y &&
        prior.scale===pose.scale && prior.carried===pose.carried)continue;
      const node=nodes[i]!, parent=pose.carried?carried:homes[i]!;
      const home=prepared.tracks[i]!.home;
      if(node.parentElement!==parent) parent.append(node);
      const x=pose.x-(pose.carried?0:home.x),y=pose.y-(pose.carried?0:home.y);
      node.style.transform=translate(x,y)+" scale("+pose.scale+")";
    }
    if(previous?.slot!==sample.slot)slot.style.transform="scaleY("+sample.slot+")";
    previous=sample;
  }
  return {engine,prepare,paint,dispose(){stage.replaceChildren();}};
}
