import { tex } from "../cases.ts";
import { LayoutGap,type OpticalScale } from "../layout-values.ts";
import { svg,number } from "../night/dom.ts";
import { extent,ink,type Piece } from "../face/box.ts";
import { em,face } from "../face/math-face.ts";
import { drawBox } from "../face/paint.ts";
import { tallCases } from "../face/tall-cases.ts";
import { typeset } from "../face/typeset.ts";
import "./tall-math.css";

const optics=(value:string):OpticalScale=>{
  if(value==="standard"||value==="nested"||value==="bounded")return value;
  throw new LayoutGap("optics","Choose standard, nested or bounded.");
};
const ems=(x:number)=>number(x,3)+" em";
const describe=(m:Piece)=>m.symbol+" · "+m.id;

export function mount(root:HTMLElement){
  const params=new URLSearchParams(location.search);
  root.innerHTML=`<section class="tall-math panel">
    <div class="controls">
      <select id="shape" aria-label="Expression"></select>
      <select id="optics" aria-label="Enclosure sizing">
        <option value="standard">Full size</option><option value="nested">94% at each level</option>
        <option value="bounded">90% floor, scripts ≥ 0.5 em</option>
      </select>
      <label><input type="checkbox" id="text"> Inline</label>
      <label><input type="checkbox" id="guides"> Guides</label>
    </div>
    <p id="question"></p>
    <div class="math-scroll" id="specimen"></div>
    <div class="controls glass">
      <label for="glass">Size <output for="glass"></output></label>
      <input id="glass" type="range" min="18" max="64" step="1" value="36">
      <a id="restore">Link to this piece</a>
    </div>
    <div class="pairing line">
      <section><h2>Inspect a piece</h2>
        <select id="piece" aria-label="Visible piece"></select>
        <p id="ownership"></p><p id="measure" class="note"></p></section>
      <section><h2>Reading the whole expression</h2>
        <p id="dimensions"></p>
        <p class="note">Guides mark the baseline, the math axis and the selected ink. Measurements use one em at the chosen size.</p>
        <p class="note">KP Equation uses geometry from Latin Modern Math 1.959.</p>
      </section>
    </div>
    <details class="line"><summary>Source and font data</summary>
      <pre id="source"></pre><p id="counts"></p>
    </details>
  </section>`;
  const controller=new AbortController(),signal=controller.signal;
  const at=(q:string)=>root.querySelector<HTMLElement>(q)!;
  const choose=(q:string)=>root.querySelector<HTMLSelectElement>(q)!;
  const input=(q:string)=>root.querySelector<HTMLInputElement>(q)!;
  const shape=choose("#shape"),policy=choose("#optics"),piece=choose("#piece");
  const glass=input("#glass"),inline=input("#text"),guides=input("#guides");
  const paper=at("#specimen");
  for(const sample of tallCases)shape.add(new Option(sample.title,sample.id));
  shape.value=params.get("sample")??tallCases[0]!.id;
  policy.value=optics(params.get("optics")??"standard");
  inline.checked=params.get("style")==="text";
  guides.checked=params.get("guides")==="1";
  if(params.has("px")){
    const value=Number(params.get("px"));
    if(!Number.isInteger(value)||value<18||value>64)throw new LayoutGap("px","Choose 18 through 64 pixels.");
    glass.value=String(value);
  }
  let inspect:(index:number)=>void;
  let center=0;
  function revealPiece(){
    const x=center*glass.valueAsNumber+18;
    if(x<paper.scrollLeft+12||x>paper.scrollLeft+paper.clientWidth-12)
      paper.scrollLeft=Math.max(0,x-paper.clientWidth/2);
  }
  function save(){
    const next=new URLSearchParams({view:"tall-math",sample:shape.value,optics:policy.value,
      px:glass.value,piece:piece.value,style:inline.checked?"text":"display",guides:guides.checked?"1":"0"});
    at("#restore").setAttribute("href","?"+next);
  }
  function resize(){
    paper.style.fontSize=glass.value+"px";
    at('[for="glass"] output').textContent=glass.value+" px";
    revealPiece();
    save();
  }
  function render(initial=false){
    const sample=tallCases.find(s=>s.id===shape.value);
    if(!sample)throw new LayoutGap("sample","Choose a listed expression.");
    const box=typeset(sample.notation,{display:!inline.checked,optics:optics(policy.value)});
    const marks=box.marks;
    const previous=initial?params.get("piece"):piece.value;
    const found=marks.findIndex(m=>m.id===previous);
    if(initial&&previous!==null&&found<0)throw new LayoutGap("piece","Choose a visible piece of this expression.");
    const selected=found<0?marks.findIndex(m=>m.symbol==="x"):found;
    const source=tex(sample.notation);
    at("#question").textContent=sample.question;at("#source").textContent=source;
    at("#counts").textContent=`${face.glyphCount} outlines · ${face.units} units per em · Math axis ${ems(em("AxisHeight"))} above the baseline.`;
    paper.replaceChildren();
    const {view,paths,select}=drawBox(paper,box,source);
    const bounds=extent(marks);
    at("#dimensions").textContent=`${marks.length} pieces · ${ems(box.width)} advance · ${ems(bounds.right-bounds.left)} of ink · ${ems(box.rise)} above and ${ems(box.depth)} below the baseline.`;
    piece.replaceChildren(...marks.map(m=>new Option(describe(m),m.id)));
    const guidesLayer=svg(view,"g",{class:"guides","aria-hidden":"true","pointer-events":"none"});
    for(const y of [0,-em("AxisHeight")])svg(guidesLayer,"path",{d:`M-.2 ${y}H${box.width+.2}`,
      class:y?"axis":"baseline","vector-effect":"non-scaling-stroke"});
    const rectangle=svg(guidesLayer,"rect",{"vector-effect":"non-scaling-stroke"});
    inspect=(i:number)=>{
      const mark=marks[i];
      if(!mark)throw new LayoutGap("piece","Select a visible glyph or rule.");
      piece.value=mark.id;
      select(i);
      paths.forEach((p,j)=>p.classList.toggle("selected",i===j));
      const b=ink(mark);
      center=(b.left+b.right)/2;revealPiece();
      for(const [k,v] of Object.entries({x:b.left,y:b.top,width:b.right-b.left,height:b.bottom-b.top}))
        rectangle.setAttribute(k,String(v));
      guidesLayer.style.display=guides.checked?"":"none";
      const membership=mark.roles.filter(r=>r!==mark.occurrence).map(r=>" · "+r).join("");
      at("#ownership").textContent=mark.occurrence+membership;
      const name=mark.kind==="glyph"?mark.glyph.id:"rule";
      at("#measure").textContent=`${name} · Script depth ${mark.level} · Size ${ems(mark.size)} · Ink ${ems(b.right-b.left)} × ${ems(b.bottom-b.top)}`;
      save();
    };
    inspect(Math.max(selected,0));
    resize();
  }
  render(true);
  for(const element of [shape,policy,inline])element.addEventListener("change",()=>render(),{signal});
  glass.addEventListener("input",resize,{signal});
  window.addEventListener("resize",revealPiece,{signal});
  for(const element of [guides,piece])element.addEventListener("change",()=>inspect(piece.selectedIndex),{signal});
  paper.addEventListener("click",event=>{
    if(!(event.target instanceof Element))return;
    const id=event.target.getAttribute("data-address");
    if(id!==null){piece.value=id;inspect(piece.selectedIndex);}
  },{signal});
  return {dispose(){controller.abort();}};
}
