import {button} from "../night/dom.ts";
import {board} from "../night/heap.ts";
import {frame,input} from "../night/heap-trace.ts";
import {drawEdit} from "../night/syntax-to-code.ts";
import {timeline} from "../night/timeline.ts";
import {splitMs} from "../lesson-time.ts";
import {inputs,initialInput} from "../passage/definition.ts";
import {functionCode,linkListing,selectable,type Program} from "../passage/listing.ts";
import {bill,heapListing} from "./code-model.ts";
import "./code.css";

type Example="compose"|"edit"|"heap";
const cases:readonly [Example,string][]=[["compose","Two uses of t"],["edit","Extract an expression"],["heap","Take the maximum"]];
function study(host:HTMLElement,example:Example){
  host.innerHTML=`<div class="controls options"></div>
    <div class="pairing line">
      <section><h3>JavaScript</h3><div class="permanent"></div></section>
      <section><h3>One call</h3><ol class="execution"></ol><p class="reason"></p><a class="related"></a></section>
    </div>
    <div class="illustration"></div>
    <div class="scrub"></div>
    <p class="note line assumptions"></p>`;
  const at=(s:string)=>host.querySelector<HTMLElement>(s)!;
  let live:ReturnType<typeof timeline>|undefined;
  let position=0,active=-1;
  let select:(step:number)=>void;
  let highlight:(step:number)=>void=()=>{};
  let program:Program;
  function show(i:number){
    if(i===active)return;
    active=i;
    highlight(i);
    const stmt=program.statements[i]!;
    const list=host.querySelectorAll(".execution button");
    list.forEach((node,k)=>node.setAttribute("aria-pressed",String(k===i)));
    at(".reason").textContent=stmt.reason;
    const link=host.querySelector<HTMLAnchorElement>(".related")!;
    link.hidden=!stmt.link;
    if(stmt.link){
      link.href="passage.html?x="+value+"#"+stmt.link;
      link.textContent="Read this step in the article";
    }
  }
  function install(next:Program){
    const step=Math.max(0,active);
    const rewrite=program?.source.sourceText!==next.source.sourceText;
    program=next;
    if(rewrite){
      at(".permanent").innerHTML=selectable(next);
      highlight=linkListing(at(".permanent"),i=>select(i));
    }
    at(".execution").replaceChildren();
    next.statements.forEach((stmt,i)=>{
      const li=at(".execution").appendChild(document.createElement("li"));
      button(li,stmt.name,()=>select(i));
      li.appendChild(document.createElement("code")).textContent=stmt.value;
    });
    active=-1;
    show(step);
  }
  const choose=(name:string,values:readonly string[],initial:string,fn:(v:string)=>void)=>{
    const label=at(".options").appendChild(document.createElement("label"));
    label.append(name+" ");
    const field=label.appendChild(document.createElement("select"));
    field.setAttribute("aria-label",name);
    for(const value of values)field.add(new Option(value,value));
    field.value=initial;
    field.onchange=()=>{live?.pause();fn(field.value);};
  };
  let value=String(initialInput);
  if(example==="compose"){
    function compose(){
      const x=inputs.find(n=>String(n)===value)!;
      install(functionCode(x));
    }
    const url=new URL(location.href);
    value=String(inputs.find(n=>String(n)===url.searchParams.get("x"))??initialInput);
    choose("Input",inputs.map(String),value,v=>{value=v;compose();});
    compose();
    select=i=>{live!.pause();live!.seek(i/3);};
    at(".assumptions").textContent="The local name t receives g(x). The return adds that number after squaring it. Choose a different input to update all four readings.";
    live=timeline(at(".scrub"),{id:"compose-code",label:"One call",durationMs:3*splitMs,
      stops:program!.statements.map(s=>s.name),reading:b=>program.statements[Math.round(b)]!.name,paint:p=>show(Math.round(p*3))});
  }else if(example==="edit"){
    let indent:2|4=2,columns=24,price=8;
    let data=bill(columns,indent,price);
    const stage=at(".illustration");
    stage.innerHTML=`<h3 class="line">How the listing was edited</h3>
      <p class="note">Only the endpoints are programs. The call above always uses the finished edit.</p>
      <div class="extract" aria-hidden="true"><div class="program"><code></code></div></div>`;
    const ink=at(".program code");
    const paint=drawEdit(ink,data.edit);
    function revise(){
      data=bill(columns,indent,price);
      install(data.listing);
      // During the lift the multiplication passes to the right of the
      // old declaration. Reserve that lane even for a wrapped endpoint.
      const crossing=Math.max(...data.edit.sample(.5).map((pose,i)=>pose.x+data.edit.tracks[i]!.token.text.length));
      const needed=Math.max(columns,Math.ceil(crossing));
      ink.style.width=needed+"ch";
      ink.style.fontSize="clamp(.875rem, "+(158/needed)+"cqi, 1rem)";
      ink.style.height=data.edit.lines*2.25+"em";
      paint(data.edit,position);
    }
    choose("Line width",["24","48"],"24",v=>{columns=Number(v);revise();});
    choose("Indent",["2","4"],"2",v=>{indent=v==="4"?4:2;revise();});
    choose("Price",["8","12"],"8",v=>{price=Number(v);revise();});
    select=i=>{live?.pause();show(i);};
    revise();show(1);
    at(".assumptions").textContent="Price × quantity changes parent from the total to the new subtotal. The addition stays with the total. The blue name has one declaration and one read.";
    live=timeline(at(".scrub"),{id:"edit-listing",durationMs:5600,label:"Move the product",initial:.5,
      stops:["Original","Space","Lift","Bind"],reading:b=>b===0?"Before extraction":b===3?"After extraction":"Editing the source",
      paint:p=>{position=p;paint(data.edit,p);}});
  }else{
    const listing=heapListing();
    install(listing);
    at(".illustration").innerHTML=`<div class="heap line"><div class="pairing">
      <figure class="tree"><figcaption>Active tree</figcaption></figure>
      <figure class="array"><figcaption>Backing array</figcaption></figure></div><p class="picked"></p></div>`;
    let token=input[4]!;
    const boards=(["tree","array"] as const).map(view=>board(at("."+view),view,key=>{
      live?.pause();token=key;project(position);
    }));
    const last=listing.statements.length-1;
    select=i=>{live!.pause();live!.seek(i/last);};
    function project(p:number){
      position=p;
      const beat=p*last,k=Math.min(last-1,beat);
      const scene=frame(k/(last-1));
      boards.forEach(board=>board(scene,token));
      show(Math.ceil(beat-1e-9));
      const item=scene.placement("array",token);
      at(".picked").textContent="Follow "+token.value+" · Index "+item.before+
        (item.after!==item.before?" → "+item.after:"")+" · "+scene.state.active+" active · "+scene.state.count+" comparisons";
    }
    const intervalsMs=[2160,2160,2160,2160,2160,splitMs];
    live=timeline(at(".scrub"),{id:"listing-heap",label:"Sift and return",durationMs:10800+splitMs,intervalsMs,
      stops:listing.statements.map(s=>s.name),reading:b=>"Step "+(Math.ceil(b-1e-9)+1)+" of "+(last+1),paint:project});
    at(".assumptions").textContent="Indices start at 0. The vertical line separates active items from the output. The double ring tracks your selection. The dashed pair is being compared.";
  }
  return {pause:live.pause,dispose(){live!.dispose();host.replaceChildren();}};
}

export function mount(root:HTMLElement){
  root.innerHTML=`<div class="code-study"><div class="controls programs"></div><div class="walk"></div></div>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let view:ReturnType<typeof study>|undefined;
  const buttons=cases.map(([id,name])=>button(at(".programs"),name,()=>open(id)));
  function open(id:Example){
    view?.dispose();
    buttons.forEach((node,i)=>node.setAttribute("aria-pressed",String(cases[i]![0]===id)));
    view=study(at(".walk"),id);
  }
  open(cases.find(([key])=>key===new URL(location.href).searchParams.get("case"))?.[0]??"compose");
  return {pause:()=>view?.pause(),dispose(){view?.dispose();root.replaceChildren();}};
}
