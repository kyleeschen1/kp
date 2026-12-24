import { anchor,camera,depth,select,terms,value,type Term } from "./depth-product.ts";
import { button,number } from "./dom.ts";
import { timeline } from "./timeline.ts";
import "./depth-box.css";
const sub=(i:number)=>String.fromCharCode(8321+i);
const contribution=({i,k,j}:Term)=>"T"+sub(i)+sub(k)+sub(j);
const productName=({i,k,j}:Term)=>"a"+sub(i)+sub(k)+" b"+sub(k)+sub(j);
const factors=({pair}:Term)=>[pair.left,pair.right].map(n=>value(n)<0?"("+number(value(n))+")":number(value(n))).join(" × ");
const px=(n:number)=>n+"px";
const position=(term:Term)=>{
  const {x,y,z}=anchor(term);
  return `translate3d(${x}px,${y}px,${z}px)`;
};
export function mount(root:HTMLElement){
  root.innerHTML=`<div class="pairing depth">
    <section class="panel">
      <p class="eyebrow">All products · Turn the stack</p>
      <div class="holder"><div class="camera">
        <div class="space scenery" aria-hidden="true"><div class="rotor"><div class="wire"></div></div></div>
        <div class="space labels"><div class="rotor"></div></div>
      </div></div>
      <div class="scrub"></div>
    </section>
    <section class="panel">
      <p class="eyebrow">One outer product · Hold k fixed</p>
      <div class="controls" id="layers"></div>
      <p id="axes"></p>
      <div class="flat" role="group" aria-label="Choose an output row and column in this layer"></div>
      <div class="line">
        <p class="eyebrow">One dot product · Add through the stack</p>
        <h2 id="sum"></h2><div class="summands"></div>
      </div>
      <div class="line focus-term" role="status"><h3></h3><p class="note"></p></div>
    </section></div>
    <p class="note line">Each layer multiplies a column of A by the matching row of B.
    Select an entry to follow its partners through the stack. The outlined numbers add up to one entry of AB.
    <a href="night.html?view=matrix-impact">Change a₂₃ and watch what happens →</a></p>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const rotor=at(".labels .rotor"),holder=at(".holder"),stage=at(".camera");
  const {width,height,distance,ox,oy,tilt,step,diameter}=depth;
  stage.style.width=px(width);stage.style.height=px(height);
  // Give labels a separate stacking context. Placing the upright
  // disks in the plane's own 3D context cuts each disk in half.
  for(const space of root.querySelectorAll<HTMLElement>(".space")){
    space.style.perspective=px(distance);
    space.style.perspectiveOrigin=px(ox)+" "+px(oy);
    const frame=space.querySelector<HTMLElement>(".rotor")!;
    frame.style.left=px(ox);frame.style.top=px(oy);
  }
  stage.style.setProperty("--tilt",tilt+"deg");
  rotor.style.setProperty("--diameter",px(diameter));
  const wire=at(".wire");
  wire.style.height=px(2*step);
  let state=select(1,2,1);
  function choose(t:Term){state=select(t.i,t.k,t.j);draw();}
  const layers=[0,1,2].map(k=>{
    const plane=document.createElement("div");
    plane.className="plane";
    plane.style.transform="translateY("+px((k-1)*step)+") rotateX(90deg)";
    at(".scenery .rotor").append(plane);
    const label=document.createElement("span");
    label.className="tier";
    label.textContent="k = "+(k+1);
    label.style.top=px(oy+(k-1)*step*Math.cos(tilt*Math.PI/180));
    stage.append(label);
    const tab=button(at("#layers"),"k = "+(k+1),()=>choose(state.dot[k]!));
    return {plane,label,tab};
  });
  const nodes=terms.map(t=>{
    const node=button(rotor,number(t.amount),()=>choose(t));
    node.className="bead";
    node.dataset["term"]=t.id;
    node.style.transform=position(t)+" rotateY(calc(-1 * var(--yaw))) rotateX(var(--tilt))";
    node.setAttribute("aria-label","Layer "+(t.k+1)+", row "+(t.i+1)+", column "+(t.j+1)+", "+factors(t)+" = "+number(t.amount));
    return {node,t};
  });
  const flat=state.layer.map((_,i)=>button(at(".flat"),"",()=>choose(state.layer[i]!)));
  const summands=state.dot.map((_,i)=>button(at(".summands"),"",()=>choose(state.dot[i]!)));
  function draw(){
    const {dot,layer,selected,result,column,row}=state;
    const {i,k,j}=selected;
    for(const {node,t} of nodes){
      node.classList.toggle("in-dot",t.cell===selected.cell);
      node.classList.toggle("in-layer",t.k===k);
      node.setAttribute("aria-pressed",String(t===selected));
    }
    const {x,z}=anchor(selected);
    wire.style.transform=`translate3d(${x}px,${-step}px,${z}px)`;
    layers.forEach(({tab,plane,label},index)=>{
      tab.setAttribute("aria-pressed",String(k===index));
      plane.classList.toggle("current",k===index);
      label.classList.toggle("current",k===index);
    });
    at("#axes").textContent="["+column.entries.map(n=>number(value(n))).join(", ")+"]ᵀ × ["+
      row.entries.map(n=>number(value(n))).join(", ")+"]";
    flat.forEach((b,index)=>{
      const t=layer[index]!;
      b.dataset["term"]=t.id;
      b.textContent=number(t.amount);
      b.setAttribute("aria-pressed",String(t===selected));
      b.setAttribute("aria-label","Row "+(t.i+1)+", column "+(t.j+1)+", "+factors(t)+" = "+number(t.amount));
    });
    at("#sum").textContent="c"+sub(i)+sub(j)+" = "+dot.map(t=>t.amount<0?"("+number(t.amount)+")":number(t.amount)).join(" + ")+" = "+number(result);
    summands.forEach((b,index)=>{
      const t=dot[index]!;
      b.dataset["term"]=t.id;
      const label=document.createElement("span");
      label.textContent="k = "+(index+1);
      b.replaceChildren(label," "+factors(t));
      b.setAttribute("aria-pressed",String(t===selected));
    });
    at(".focus-term h3").textContent=contribution(selected)+" = "+productName(selected)+" = "+
      factors(selected)+" = "+number(selected.amount);
    at(".focus-term p").textContent=selected.amount===0?
      "The zero contributes nothing to the sum. The same pair still belongs to both selections.":
      "This product belongs to layer "+(k+1)+" and to the sum for row "+(i+1)+", column "+(j+1)+".";
  }
  draw();
  const player=timeline(at(".scrub"),{id:"depth",label:"Turn the matrix layers",durationMs:3900,
    stops:["Left","Front","Right"],reading:b=>b===1?"Look down the selected column of products.":
      "Select any number. Turn without changing the product.",
    paint:p=>stage.style.setProperty("--yaw",camera(p).yaw+"deg")});
  const size=()=>stage.style.transform="translate(-50%, -50%) scale("+holder.clientWidth/width+")";
  size();
  const observer=new ResizeObserver(size);
  observer.observe(holder);
  return {pause:player.pause,dispose(){observer.disconnect();player.dispose();root.replaceChildren();}};
}
