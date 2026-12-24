import { LayoutGap } from "../layout-values.ts";
import { number,svg } from "../night/dom.ts";
import { matrixTable,shapeChecks,shapes } from "./matrix-table.ts";
import { hessianTable,surfaces } from "./hessian-table.ts";
import { readTables,type Context } from "./reference-reader.ts";
import "./linear.css";

function matrices({host,signal,params,save}:Context){
  host.innerHTML=`<h2>Which expressions have a shape?</h2>
    <div class="controls"><label>A <select id="A"></select></label>
    <label>B <select id="B"></select></label><span class="note" id="v"></span></div>
    <dl id="outputs"></dl><p id="reason" role="status"></p>`;
  const menu=(key:string,value:string)=>{
    const el=host.querySelector<HTMLSelectElement>("#"+key)!;
    for(const size of shapes)el.add(new Option(size[0]+" × "+size[1],size));
    el.value=params.get(key)??value;
    el.addEventListener("change",render,{signal});
    return el;
  };
  const a=menu("A","23"),b=menu("B","31");
  let current="";
  function render(){
    const values=shapeChecks(a.value,b.value);
    host.querySelector("#v")!.textContent="v has "+a.value[1]+" entries.";
    host.querySelector("dl")!.replaceChildren(...values.map((item,i)=>{
      const group=document.createElement("div");
      const title=document.createElement("dt"),value=document.createElement("dd");
      title.textContent=matrixTable.rows[i]!.name;value.textContent=item.outcome;
      group.append(title,value);
      if(item.id===current){
        group.className="current";
        host.querySelector("#reason")!.textContent=item.reason;
      }
      return group;
    }));
    save();
  }
  return {select(id:string){current=id;render();},state:()=>({A:a.value,B:b.value})};
}

function height(v:number){
  const rounded=Number(v.toFixed(8));
  return rounded&&Math.abs(rounded)<1e-5?rounded.toFixed(8).replace("-","−"):number(rounded,8);
}

function hessian({host,signal,params,save,focus}:Context){
  host.innerHTML=`<h2>What does the quadratic term leave out?</h2>
    <div class="pairing">
      <figure><div id="curve"></div><figcaption>Solid curve · full function &nbsp; Dashed · quadratic term<span id="context"></span></figcaption></figure>
      <section>
        <div class="controls"><label>Direction <select id="axis">
          <option value="y">Along y</option><option value="x">Along x</option><option value="both">Along x = y</option>
        </select></label></div>
        <div class="controls"><label for="distance">t = <output></output></label>
          <input type="range" id="distance" min="-100" max="100"></div>
        <p id="actual"></p><p id="other"></p>
        <div class="line"><h3>Read the four entries at the origin</h3>
          <div class="controls" id="derivatives"></div><p id="partial"></p></div>
      </section>
    </div>`;
  const q=(id:string)=>host.querySelector<HTMLElement>("#"+id)!;
  const axis=host.querySelector("select")!,distance=host.querySelector("input")!;
  axis.value=params.get("axis")??"y";
  const initial=Number(params.get("t")??"80");
  if(!Number.isInteger(initial)||Math.abs(initial)>100)throw new LayoutGap("t","Move t from −100 to 100 hundredths.");
  distance.value=String(initial);
  let lit=params.get("partial")??"yy";
  const plane=svg(q("curve"),"svg",{viewBox:"0 0 440 266",role:"img"});
  const px=(v:number)=>220+190*v;
  svg(plane,"path",{class:"axes",d:"M12 133H420M220 10V254"});
  for(const x of [-1,1])svg(plane,"text",{x:px(x),y:154,"text-anchor":"middle"},number(x));
  const neighbor=svg(plane,"path",{class:"neighbor"});
  const neighborDot=svg(plane,"circle",{class:"neighbor-dot",r:4});
  const full=svg(plane,"path",{class:"full"}),quadratic=svg(plane,"path",{class:"quadratic"});
  const at=svg(plane,"path",{class:"difference"});
  const dot=svg(plane,"circle",{class:"moving",r:5});
  const predicted=svg(plane,"circle",{class:"predicted",r:7});
  let current=surfaces[0]!,pinned:typeof current|undefined,scale=1;
  const py=(y:number)=>133-111*y/scale;
  function position(){
    const t=distance.valueAsNumber/100;
    const r=current.slice(t,axis.value);
    host.querySelector("output")!.textContent=number(t);
    q("actual").textContent=`${current.name} at (${number(r.x)}, ${number(r.y)}) · Full ${height(r.height)}, quadratic ${height(r.estimate)}, difference ${height(r.height-r.estimate)}.`;
    const other=pinned?.slice(t,axis.value);
    q("other").textContent=other?`${pinned!.name} at the same point · Full ${height(other.height)}, quadratic ${height(other.estimate)}.`:"";
    if(other){
      neighborDot.setAttribute("cx",String(px(t)));neighborDot.setAttribute("cy",String(py(other.height)));
    }
    plane.setAttribute("aria-label",q("actual").textContent+" "+q("other").textContent);
    at.setAttribute("d",`M${px(t)} ${py(r.estimate)}V${py(r.height)}`);
    for(const [node,z] of [[dot,r.height],[predicted,r.estimate]] as const){
      node.setAttribute("cx",String(px(t)));node.setAttribute("cy",String(py(z)));
    }
    save();
  }
  function draw(){
    const samples=Array.from({length:121},(_,i)=>current.slice(i/60-1,axis.value));
    const comparison=pinned?Array.from({length:121},(_,i)=>pinned!.slice(i/60-1,axis.value).height):[];
    scale=Math.max(1,...samples.flatMap(r=>[Math.abs(r.height),Math.abs(r.estimate)]),...comparison.map(Math.abs));
    neighbor.setAttribute("d",pinned?"M"+comparison.map((v,i)=>px(i/60-1)+" "+py(v)).join("L"):"");
    neighborDot.setAttribute("visibility",pinned?"visible":"hidden");
    q("context").textContent=pinned?" · Dotted curve · "+pinned.name:"";
    for(const [path,key] of [[full,"height"],[quadratic,"estimate"]] as const)
      path.setAttribute("d","M"+samples.map((s,i)=>px(i/60-1)+" "+py(s[key])).join("L"));
    position();
  }
  const directions=["xx","xy","yx","yy"];
  const buttons=directions.map(id=>{
    const button=document.createElement("button");
    button.textContent="f"+id.replaceAll("x","ₓ").replaceAll("y","ᵧ");
    button.addEventListener("click",()=>{lit=id;read();},{signal});
    q("derivatives").append(button);return button;
  });
  function read(){
    const i=directions.indexOf(lit);
    if(i<0)throw new LayoutGap("partial","Select one of the four entries.");
    buttons.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===i)));
    const r=Math.floor(i/2),c=i%2;
    focus(lit);
    q("partial").textContent=`Differentiate first in ${lit[0]}, then in ${lit[1]}. Row ${r+1}, column ${c+1} gives ${number(current.matrix[r]![c]!)}. The determinant is ${number(current.determinant)}.`;
    save();
  }
  axis.addEventListener("change",draw,{signal});
  distance.addEventListener("input",position,{signal});
  return {select(id:string,pin:string){
    current=surfaces.find(s=>s.id===id)!;
    pinned=surfaces.find(s=>s.id===pin&&s!==current);read();draw();
  },state:()=>({axis:axis.value,t:distance.value,partial:lit})};
}

export function mount(root:HTMLElement){
  return readTables(root,"linear",[
    {label:"Hessians and extrema",table:hessianTable,start:"positive",study:hessian,
      note:"All seven functions have zero gradient at the origin and continuous second partial derivatives. Compare the last three rows along the y axis."},
    {label:"Matrix operations",table:matrixTable,start:"product",study:matrices,
      note:"Use real matrices and column vectors. Change A and B below to test these shape requirements."}
  ]);
}
