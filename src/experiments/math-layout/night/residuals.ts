import {button} from "./dom.ts";
import {cases,project,prompt,ratio,routes,solution,vector} from "./least-squares.ts";
import "./residuals.css";

const fits=cases.map(({x,y})=>project(x,y));
const changed=project(cases[2].x,[2,0,5]);
function explanation(key:typeof routes[number]["id"],q:ReturnType<typeof project>){
  const beta=ratio(q.n,q.d),score=q.y.reduce((s,x)=>s+x*x,0);
  switch(key){
    case "arithmetic":
      return q.guaranteed?"The best common prediction is the mean, "+beta+". The deviations from it cancel. Try the predictions 1 and 3. Each gives a larger sum of squares.":
        "Multiply each entry in x by the matching observation and add to get "+q.n+
        ". Divide by the sum of squared entries, "+q.d+". For any multiplier b, the squared errors add to "+
        score+" − "+2*q.n+"b + "+q.d+"b². The minimum occurs at b = "+beta+".";
    case "calculus":
      return "The derivative of the sum of squared errors is "+2*q.d+"b − "+2*q.n+
        ". Its slope is positive, so its zero at b = "+beta+
        " gives the minimum. For several columns the partial derivatives give Xᵀ(y − Xβ) = 0.";
    case "geometry":
      return "Project y onto the line through x. The multiplier (x · y)/(x · x) is "+q.n+
        "/"+q.d+". The leftover vector r is perpendicular to x. Its sum is the dot product with the all-ones vector.";
    case "statistics":
      return "The fit uses x and y alone. In the model y = xβ + ε with fixed x and zero conditional mean error, "+
        "the estimated multiplier is unbiased. That assumption concerns repeated samples. It cannot force this particular residual sum to vanish.";
  }
}

function assessment(host:HTMLElement,returnToExamples:()=>void){
  const item=prompt();
  const title=document.createElement("h2");
  title.tabIndex=-1;
  title.textContent="Try two columns";
  host.replaceChildren(title);
  const state=document.createElement("p");
  state.className="math given";
  for(const expression of ["x₁ = "+vector(item.first),"x₂ = "+vector(item.second),"y = "+vector(item.y)]){
    const term=document.createElement("span");
    term.textContent=expression;
    state.append(term);
  }
  const text=document.createElement("p");
  text.textContent=item.text;
  host.append(state,text);
  const controls=document.createElement("div");
  controls.className="controls";
  host.append(controls);
  const reveal=button(controls,"Check my reasoning",()=>{
    const key=solution(item.ref);
    const result=document.createElement("section");
    result.className="line";
    result.tabIndex=-1;
    result.innerHTML=`<h3>Yes, for every response.</h3>
      <p>The two columns add to ${vector(key.constant)}. A residual perpendicular to both columns is perpendicular to their sum.
      Its entries must add to zero.</p>
      <p>Another way to see it is to fit the mean of the outer observations. Their two residuals cancel.
      The second column fits the middle observation exactly.
      The fit is ${vector(key.fitted)} and the residual is ${vector(key.residual)}.</p>
      <details><summary>What if we repeat the first column?</summary>
      <p>Appending it gives two different solutions, ${key.duplicate.map(v=>vector(v)).join(" and ")}.
      Both give the same projection. The Gram matrix XᵀX is now singular.
      The fitted vector remains unique even though the coefficients can vary.</p></details>`;
    host.append(result);
    reveal.disabled=true;
    result.focus();
  });
  button(controls,"Return to the fits",returnToExamples);
  title.focus();
}

export function mount(root:HTMLElement){
  const stage=document.createElement("section");
  stage.className="panel residuals";
  root.append(stage);
  let row=0,alter=false;
  let route:typeof routes[number]=routes[0];
  function show(returning=false){
    stage.innerHTML=`<div class="controls" id="routes"></div>
      <p class="note" id="requirements"></p>
      <p>Fit a multiple of x to y by minimizing the sum of squared errors. Subtract the fit from the observations to get r.</p>
      <div class="examples"></div>
      <div class="controls" id="change"></div>
      <div class="line pairing"><div><h3 id="reason"></h3><p id="why"></p></div>
        <div><h3 id="lens"></h3><p id="reading"></p></div></div>
      <div class="line" id="practice"></div>`;
    const at=(s:string)=>stage.querySelector<HTMLElement>(s)!;
    const tabs=routes.map(r=>button(at("#routes"),r.title,()=>{route=r;paint();}));
    const cards=cases.map(({id},i)=>{
      const b=button(at(".examples"),"",()=>{row=i;paint();});
      b.dataset["example"]=id;
      b.innerHTML=`<strong></strong><span class="math"></span><span class="math"></span>
        <span class="math"></span><span class="math"></span><span class="sum"></span>`;
      return b;
    });
    const change=button(at("#change"),"",()=>{alter=!alter;row=2;paint();});
    const start=button(at("#practice"),"Try two columns without hints",()=>assessment(stage,()=>show(true)));
    function paint(){
      const examples=[fits[0]!,fits[1]!,alter?changed:fits[2]!];
      cards.forEach((b,i)=>{
        const q=examples[i]!;
        b.setAttribute("aria-pressed",String(i===row));
        b.querySelector("strong")!.textContent=q.conclusion;
        const cells=["x = "+vector(q.x),"y = "+vector(q.y),"Fit = "+vector(q.fitted,q.d),
          "r = "+vector(q.residual,q.d),"Residual sum = "+ratio(q.total,q.d)];
        b.querySelectorAll("span").forEach((s,j)=>s.textContent=cells[j]!);
      });
      const q=examples[row]!;
      change.textContent=alter?"Restore the last 4":"Change the last 4 to 5";
      change.setAttribute("aria-pressed",String(alter));
      tabs.forEach((b,i)=>b.setAttribute("aria-pressed",String(routes[i]===route)));
      at("#requirements").textContent="Uses "+route.need.toLowerCase()+". Save "+route.later.toLowerCase()+" for later.";
      at("#reason").textContent=route.id==="arithmetic"?"Multiply corresponding entries in x and r. Their products add to zero.":"x · r = "+ratio(q.orthogonality,q.d)+" in this fit";
      at("#why").textContent=q.guaranteed?"Here x is all ones. Multiplying the residuals by those ones and adding gives zero for every possible y.":
        row===1?"Only the first residual must vanish. The second entry of x is zero, so the second observation has no influence on the fitted value.":
        alter?"Changing 4 to 5 broke the cancellation. Only the sum weighted by x still vanishes.":
        "The three residuals cancel for these data. To find out whether they have to, change just the last observation.";
      at("#lens").textContent=route.title+" · multiplier "+ratio(q.n,q.d);
      at("#reading").textContent=explanation(route.id,q);
    }
    paint();
    if(returning)start.focus();
  }
  show();
  return {dispose(){root.replaceChildren();}};
}
