import { MatrixProductGap } from "../../../math/matrix-product.ts";
import { button, number, svg } from "./dom.ts";
import { blocks, fold, groups, nameOf, partition, stops, value, type Side } from "./block-model.ts";
import { product } from "./matrix-example.ts";
import { timeline } from "./timeline.ts";
import "./blocks.css";

const A=product.leftParts;
const entries=A.rows.flatMap(r=>r.entries.map((entry,j)=>({entry,name:nameOf(r.index,j)})));
type Entry=typeof entries[number]["entry"];
const move=(x:number,y:number,s:number)=>`translate(${x} ${y}) scale(${s})`;

export function tiles(host:HTMLElement,side:Side,shared=blocks,read=value) {
  const {rows}=side==="A"?A:product.rightParts;
  const drawing=svg(host,"svg",{viewBox:"0 0 310 192",role:"img"});
  const panels=svg(drawing,"g"),ink=svg(drawing,"g"),names=svg(drawing,"g");
  const atoms=rows.flatMap(r=>r.entries.map((entry,j)=>{
    const x=55+100*j,y=96+60*(r.index-(rows.length-1)/2);
    const node=svg(ink,"g",{"data-entry":entry.id});
    svg(node,"rect",{x:-45,y:-25,width:90,height:50,rx:6});
    svg(node,"text",{y:7},number(read(entry)));
    return {entry,node,x,y};
  }));
  const sections=(["rows","columns","blocks"] as const).flatMap(kind=>
    groups(side,kind,shared).map(({id,name,entries},i)=>{
      const members=atoms.filter(atom=>entries.includes(atom.entry));
      const xs=members.map(a=>a.x),ys=members.map(a=>a.y);
      const x=(Math.min(...xs)+Math.max(...xs))/2,y=(Math.min(...ys)+Math.max(...ys))/2;
      const h=new Set(ys).size,w=new Set(xs).size;
      const card=svg(panels,"rect",{x:x-w*50+5,y:y-h*30+5,width:w*100-10,height:h*60-10,
        rx:7,"data-group":id});
      const label=svg(names,"g");
      svg(label,"text",{y:-1},name);
      svg(label,"text",{class:"dimensions",y:18},h+" × "+w);
      return {members,x,y,card,label,kind,i,name,h,w};
    }));
  return (frame:ReturnType<typeof fold>,selected:Entry)=>{
    const reading:string[]=[];
    for(const {members,x,y,card,label,kind,i,name,h,w} of sections) {
      const active=kind===frame.kind;
      const f=active?frame.amount(i):0;
      const open=Math.max(0,1-f*2),closed=Math.max(0,2*f-1);
      card.setAttribute("opacity",String(Math.min(1,f*3)));
      card.classList.toggle("selected",members.some(m=>m.entry===selected));
      label.setAttribute("transform",move(x,y,closed));
      if(!active)continue;
      reading.push(f>=.5?name+" "+h+" by "+w:members.map(m=>number(read(m.entry))).join(", "));
      for(const {node,entry,x:ax,y:ay} of members){
        node.setAttribute("transform",move(ax+(x-ax)*f,ay+(y-ay)*f,open));
        node.classList.toggle("selected",entry===selected);
      }
    }
    const description=side+" grouped by "+frame.kind+". "+reading.join(". ");
    if (drawing.getAttribute("aria-label")!==description)drawing.setAttribute("aria-label",description);
  };
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel partition">
    <div class="controls"><label>Follow <select></select></label><p id="owner" role="status"></p></div>
    <div class="inputs"><figure><figcaption>A <small>2 × 3</small></figcaption></figure>
    <span>×</span><figure><figcaption>B <small>3 × 3</small></figcaption></figure></div>
    <div class="scrub"></div>
    <div class="line sums"></div>
    <p class="note">The first two columns of A meet the first two rows of B. The remaining column meets the remaining row. Both products have the same size, so we can add them.</p>
    <div class="line controls"><span>Split A after column 2.</span><div class="attempt"></div><p class="note" role="status"></p></div>
    </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const left=tiles(at("figure"),"A"), right=tiles(at("figure:last-child"),"B");
  const select=root.querySelector("select")!;
  for(const {entry,name} of entries) select.add(new Option(name+" = "+number(value(entry)),entry.id));
  select.value=A.cell(1,2).id;
  const sums=at(".sums");
  for(const [i,caption] of ["A₁ B₁","A₂ B₂","AB"].entries()){
    if(i) sums.append(i===1?"+":"=");
    const figure=document.createElement("figure");
    const label=document.createElement("figcaption");
    label.textContent=caption;
    figure.append(label);
    const grid=document.createElement("div");
    grid.className="partial";
    for(const [j,cell] of product.cells.entries()){
      const v=document.createElement("span");
      v.textContent=number(blocks[i]?.contributions[j]?.sum??value(cell.result));
      grid.append(v);
    }
    figure.append(grid);
    sums.append(figure);
  }
  function paint(p:number){
    const {entry,name}=entries[select.selectedIndex]!;
    const frame=fold(p);
    left(frame,entry);
    right(frame,entry);
    const options=groups("A",frame.kind);
    const i=options.findIndex(s=>s.entries.includes(entry));
    const text=name+(frame.amount(i)>.5?" is inside "+options[i]!.name+" of A.":" is visible in A.")+
      " Its value stays "+number(value(entry))+".";
    if(at("#owner").textContent!==text)at("#owner").textContent=text;
  }
  const player=timeline(at(".scrub"),{id:"blocks",durationMs:9000,stops,paint,label:"Regroup the two factors",
    reading:beat=>beat===0?"Follow an entry in A.":beat<=1?"Read each row as one object.":
      beat<=2?"Read down the columns. No entries change places.":
      beat<=3?"Split at k = 2 in both matrices.":beat<=4?"Open A₂ and B₂. Keep the first pair folded.":
      "Return to the same entries."});
  select.onchange=()=>{player.pause();paint(player.position());};
  const test=button(at(".attempt"),"Try B after row 1",()=>{
    player.pause();
    try{partition(2,1);}
    catch(error){
      if(!(error instanceof MatrixProductGap))throw error;
      at(".line.controls p").textContent=error.message;
    }
  });
  return {pause:player.pause,dispose(){player.dispose();test.onclick=null;select.onchange=null;root.replaceChildren();}};
}
