import {button} from "./dom.ts";
import {change,flow,means,pairs,records,rightRows,snapshots} from "./tool-examples.ts";
import "./tool-traces.css";

function table(host:HTMLElement,title:string,labels:string[],rows:(string|number)[][]){
  const t=document.createElement("table");
  t.createCaption().textContent=title;
  const top=t.createTHead().insertRow();
  for(const label of labels){
    const th=document.createElement("th");
    th.scope="col";
    th.textContent=label;
    top.append(th);
  }
  const body=t.createTBody();
  if(!rows.length){
    const empty=body.insertRow().insertCell();
    empty.colSpan=labels.length;
    empty.textContent="No lines";
  }
  const elements=rows.map(row=>{
    const tr=body.insertRow();
    for(const v of row)tr.insertCell().textContent=String(v);
    return tr;
  });
  host.append(t);
  return elements;
}

function controls(host:HTMLElement,labels:readonly string[],select:(i:number)=>void){
  const bar=document.createElement("div");
  bar.className="controls";
  host.append(bar);
  const tabs=labels.map((label,i)=>button(bar,label,()=>go(i)));
  function go(i:number){
    tabs.forEach((b,j)=>b.setAttribute("aria-pressed",String(i===j)));
    select(i);
  }
  go(0);
}
function check(host:HTMLElement,question:string,answer:()=>string){
  const card=document.createElement("div");
  card.className="line";
  const q=document.createElement("h3");
  q.textContent=question;
  card.append(q);
  const reveal=button(card,"Check",()=>{
    const p=document.createElement("p");
    p.setAttribute("role","status");
    p.textContent=answer();
    card.append(p);
    reveal.disabled=true;
  });
  host.append(card);
}
const source=()=>records.map(r=>[r.id,r.key,r.value]);
function groups(host:HTMLElement){
  const {summary,aligned}=means(records);
  const left=document.createElement("div"),right=document.createElement("div");
  const reduce=table(right,"One row per key",["Key","Mean","Uses"],summary.map(g=>[g.key,g.mean,g.origins.join(", ")]));
  const broadcast=table(right,"One output per source row",["Row","Key","Mean"],aligned.map(r=>[r.id,r.key,r.mean]));
  const input=table(left,"Readings",["Row","Key","Value"],source());
  const code=document.createElement("pre");
  code.textContent="g = df.groupby('key')['value']\ng.mean()\ng.transform('mean')";
  left.prepend(code);
  const pick=document.createElement("div");
  left.append(pick);
  controls(pick,records.map(r=>"Follow "+r.id),i=>{
    const r=records[i]!;
    input.forEach((tr,j)=>tr.classList.toggle("chosen",i===j));
    reduce.forEach((tr,j)=>tr.classList.toggle("chosen",summary[j]!.origins.includes(r.id)));
    broadcast.forEach((tr,j)=>tr.classList.toggle("chosen",aligned[j]!.id===r.id));
  });
  host.append(left,right);
  check(left,"If L3 changes to 6, whose transformed value changes?",()=>{
    const update=means(records.map(r=>r.id==="L3"?{...r,value:6}:r));
    return "L1 and L3 share the new mean. In source order the result is ["+update.aligned.map(r=>r.mean).join(", ")+"].";
  });
}

function join(host:HTMLElement){
  const left=document.createElement("div"),right=document.createElement("div");
  const leftRows=records.filter(r=>r.key==="A");
  const first=table(left,"Left input · two A rows",["Left ID","Key","Value"],source().filter(row=>row[1]==="A"));
  table(left,"Right input · three A rows",["Right ID","Key"],rightRows.map(r=>[r.id,r.key]));
  const output=pairs(leftRows,rightRows);
  const matches=table(right,"Inner join on key",["Left ID","Right ID","Key"],output.map(m=>[m.left,m.right,m.key]));
  controls(right,leftRows.map(r=>"Follow "+r.id),i=>{
    first.forEach((tr,j)=>tr.classList.toggle("chosen",j===i));
    matches.forEach((tr,j)=>tr.classList.toggle("chosen",output[j]!.left===leftRows[i]!.id));
  });
  check(right,"If R3 moves to key B, how many pairs remain?",()=>{
    const n=pairs(leftRows,rightRows.map(r=>r.id==="R3"?{...r,key:"B"}:r)).length;
    return "Each left A now matches two right rows. That gives "+n+" pairs. No B is present on the left.";
  });
  host.append(left,right);
}
function staging(host:HTMLElement){
  const left=document.createElement("div"),right=document.createElement("div");
  const names=["Start","Edit to v2","Stage","Edit to v3","Commit"];
  const states=table(left,"One tracked file",["Action","HEAD","Index","Working"],snapshots.map((s,i)=>[names[i]!,s.head,s.index,s.working]));
  const title=document.createElement("h3"),history=document.createElement("p"),details=document.createElement("p");
  controls(right,names,i=>{
    states.forEach((tr,j)=>tr.classList.toggle("chosen",i===j));
    const s=snapshots[i]!;
    title.textContent=names[i]!;
    history.textContent="Committed versions   "+s.history.join(" → ");
    details.textContent=(s.head===s.index?"No change is staged.":"The index holds "+s.index+" for the next commit.")+
      (s.working===s.index?" The working file matches the index.":" The working file has an unstaged edit to "+s.working+".");
  });
  right.append(title,history,details);
  check(right,"What if you stage again just before committing?",()=>{
    const end=change(change(snapshots[3]!,{kind:"stage"}),{kind:"commit"});
    return "Staging copies the current file into the index. The new commit contains "+end.head+".";
  });
  host.append(left,right);
}
function pipeline(host:HTMLElement){
  const left=document.createElement("div"),right=document.createElement("div");
  const cmd=document.createElement("pre"),read=document.createElement("div"),results=document.createElement("div");
  const missing=button(right,"",()=>{absent=!absent;paint();});
  let absent=false,pipe=false;
  function paint(){
    const f=flow(pipe?"pipe":"file",absent);
    const line=(args:string[])=>args.map(a=>a.includes(" ")?"'"+a+"'":a).join(" ");
    cmd.textContent=(f.producer?line(f.producer)+" | ":"")+line(f.args);
    missing.textContent=absent?"Restore file":"Try missing file";
    missing.setAttribute("aria-pressed",String(absent));
    read.replaceChildren();
    results.replaceChildren();
    table(read,"What grep receives",["Channel","Data"],[
      ["Arguments",JSON.stringify(f.args.slice(1))],
      ["Standard input",pipe?f.stdin.length+" lines from cat":"Unused"],
      ["Filename given to grep",pipe?"None":f.args[2]!]
    ]);
    table(results,"Lines read by grep",["Identity","Text"],f.read.map(r=>[r.id,r.text]));
    table(results,"Standard output",["Identity","Text"],f.stdout.map(r=>[r.id,r.text]));
    const status=document.createElement("p");
    status.textContent="Standard error · "+(absent?f.stderr[0]!.process+" cannot open absent.txt.":"Empty. L3 keeps its place after L1.");
    results.append(status);
  }
  controls(left,["File argument","Pipe"],i=>{pipe=i===1;paint();});
  left.append(cmd,read);
  right.append(results);
  check(left,"Does a missing file put a diagnostic in the pipe?",()=>"No. A plain pipe carries standard output. The file error goes to standard error on the process that tried to open it.");
  host.append(left,right);
}

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel tools-demo"><div class="topics"></div><div class="line pairing"></div>
    <p class="line note">Local examples only. Grouping uses complete numeric rows and a single key. The join shows matching pairs.
    Git uses one tracked file. The pipeline follows whole lines. No command runs and no file is opened.</p></section>`;
  const stage=root.querySelector<HTMLElement>(".pairing")!;
  controls(root.querySelector<HTMLElement>(".topics")!,["Group means","Join","Git index","Pipeline"],i=>{
    stage.replaceChildren();
    [groups,join,staging,pipeline][i]!(stage);
  });
  return {dispose(){root.replaceChildren();}};
}
