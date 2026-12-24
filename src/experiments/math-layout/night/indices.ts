import "katex/dist/katex.css";
import { layout } from "../layout.ts";
import { draw } from "../ink.ts";
import { button,number } from "./dom.ts";
import { initialSum, notation, requestName, roles, uses, type Role } from "./indexed-sum.ts";
import "./indices.css";

const levels=["Identify","Syntax","Binding","Execute","Substitute","Interpret","Step back"];
const page=`<div class="indices">
  <div class="pairing">
    <section class="panel">
      <div class="eyebrow">Choose an occurrence</div>
      <div class="symbolic" role="img"></div>
      <div class="controls" id="where"></div>
      <label class="show"><input type="checkbox" id="times"> Show implied multiplication</label>
      <div class="line">
        <h3>Can the name change?</h3>
        <div class="controls" id="renames"></div>
        <p role="status" class="note">A fresh name must reach the whole sum.</p>
      </div>
    </section>
    <section class="panel lenses">
      <div class="eyebrow">How far do you want to go?</div>
      <div class="controls" id="scale"></div>
      <h2 class="line" id="heading"></h2>
      <p id="explanation"></p>
      <p class="note" id="scope"></p>
    </section>
  </div>
  <section class="panel worked">
    <div class="controls"><h3>Fix row 2 and take n = 3</h3>
      <button class="primary" aria-controls="expanded" id="expand">Expand three terms</button></div>
    <div id="expanded" hidden>
      <div class="expanded" role="img"></div>
      <div id="pair-terms"></div>
      <div class="line result"><div class="math" id="total"></div><p id="vector"></p></div>
      <p class="note">These values use the second column of B as x in the <a href="?view=matrix-impact&at=0">matrix example</a>.</p>
    </div>
  </section>
</div>`;

export function mount(root:HTMLElement) {
  root.innerHTML=page;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  const times=root.querySelector<HTMLInputElement>("#times")!;
  const expand=root.querySelector<HTMLButtonElement>("#expand")!;
  const message=at("[role=status]");
  let sum=initialSum(), role:Role="column", level=1, chosen=1, open=false;
  const choose=(r:Role)=>{
    role=r;
    display();
  };
  const members=roles.map(r=>button(at("#where"),"",()=>choose(r)));
  const readings=levels.map((name,i)=>button(at("#scale"),(i+1)+" "+name,()=>{
    level=i;
    if(level>=3) open=true;
    display();
  }));
  const rename=button(at("#renames"),"",()=>propose("all"));
  button(at("#renames"),"Only this one",()=>propose("one"));
  button(at("#renames"),"Try i",()=>propose("capture"));

  function propose(mode:"all"|"one"|"capture"){
    const next=mode==="capture"?"i":sum.letter==="j"?"k":"j";
    const proposal=requestName(sum.letter,next,mode==="one"?role:undefined);
    message.classList.toggle("rejected",proposal.kind==="gap");
    if (proposal.kind==="gap"){
      message.textContent=proposal.message;
      return;
    }
    sum=proposal;
    message.textContent="The counter and both references now use "+next+". The pairs and sum are unchanged.";
    display();
  }
  const cards=sum.terms.map(({index})=>button(at("#pair-terms"),"",()=>{
    chosen=index;
    level=3;
    display();
  }));

  function write(selector:string,expanded:boolean){
    const {sum:top,expansion}=notation(sum,times.checked);
    const box=layout(expanded?expansion:top), ink=draw(box);
    const current=sum.terms[chosen-1]!;
    const index=sum.letter;
    const host=at(selector);
    host.setAttribute("aria-label",expanded ?
      "y sub two equals a two one times x one, plus a two two times x two, plus a two three times x three." :
      `y sub i equals the sum from ${index} equals 1 to n of a sub i ${index} times x sub ${index}.`);
    [...ink.querySelectorAll<SVGElement>("[data-instance]")].forEach((mark,i)=>{
      const occurrence=box.marks[i]!.occurrence;
      if (!occurrence)return;
      const member=roles.find(r=>uses[r]===occurrence);
      const ref=current.refs.find(reference=>reference.id===occurrence);
      if(member){
        mark.dataset["index"]=member;
        mark.classList.add(member===role?"current":"related");
        mark.onclick=()=>choose(member);
      }else if(ref) {
        mark.classList.add(ref.from===uses[role] || role==="counter"?"current":"related");
        mark.dataset["source"]=ref.from;
      }else if(occurrence.includes("times"))mark.classList.add("multiply");
    });
    host.replaceChildren(ink);
  }
  function display(){
    const n=sum.letter;
    const roleName=role==="counter"?"under ∑":role==="column"?"in a":"in x";
    const purpose=role==="counter"?"It declares the counter. Its first value is 1.":
      role==="column"?"It is the second subscript of a. The first, i, chooses a row. This one chooses a column.":
      "It selects a component of the vector x. Its position matches the column of a.";
    const item=sum.terms[chosen-1]!;
    const details=[
      ["An index",`Say “${n==="j"?"jay":"kay"}.” This ${n} is an integer index. It tells you which item to use.`],
      [`The ${n} ${roleName}`,purpose],
      ["A local name",`The ${n} under ∑ controls both subscripts. It runs from 1 to n while i stays fixed. Its scope ends with this sum.`],
      ["Pair, multiply, add",`Take ${n} = ${chosen}. Pair column ${chosen} of row 2 with component ${chosen} of x. Their product is ${number(item.amount)}. Add it to the other contributions.`],
      ["Three terms replace the sum",`Set i = 2. Each value of ${n} replaces both subscripts together. The addition signs come from the summation.`],
      ["One dot product","Take the second row of A and the vector x. Multiply matching positions and add to get the scalar y₂. A zero term still has a position."],
      ["One row of y = Ax",`A maps three inputs to two outputs. Row 2 supplies just one of them. In this example the full output vector is (${sum.column.join(", ")}).`]
    ] as const;
    const [heading,explain]=details[level]!;
    at("#heading").textContent=heading;
    at("#explanation").textContent=explain;
    at("#scope").textContent=`Selected   ·   ${n} ${roleName}   ·   ${level>=3?"row 2, pair "+chosen:"one of three occurrences"}`;
    members.forEach((node,i)=>{
      node.textContent=n+" "+["under ∑","in a","in x"][i];
      node.setAttribute("aria-pressed",String(roles[i]===role));
    });
    readings.forEach((node,i)=>node.setAttribute("aria-pressed",String(level===i)));
    rename.textContent="Rename all to "+(n==="j"?"k":"j");
    write(".symbolic",false);
    at("#expanded").hidden=!open;
    expand.setAttribute("aria-expanded",String(open));
    expand.textContent=open?"Collapse the example":"Expand three terms";
    if(!open)return;
    write(".expanded",true);
    cards.forEach((node,i)=>{
      const {index,a,x,amount,pair}=sum.terms[i]!;
      node.textContent=`${n} = ${index}      ${number(a)} × ${number(x)} = ${number(amount)}`;
      node.dataset["pair"]=pair.product.id;
      node.setAttribute("aria-pressed",String(index===chosen));
    });
    at("#total").textContent="y₂ = "+sum.terms.map(t=>number(t.amount)).join(" + ")+" = "+sum.output;
    at("#vector").textContent="Row 2 is ("+sum.terms.map(t=>number(t.a)).join(", ")+"). Vector x is ("+
      sum.terms.map(t=>number(t.x)).join(", ")+").";
  }
  times.onchange=display;
  expand.onclick=()=>{open=!open;display();};
  display();
  return {dispose(){
    times.onchange=null;
    for (const node of root.querySelectorAll<HTMLElement>("button")) node.onclick=null;
    for (const node of root.querySelectorAll<SVGElement>("[data-index]")) node.onclick=null;
  }};
}
