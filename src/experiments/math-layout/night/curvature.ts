import {button,number} from "./dom.ts";
import {coefficients,quartic,type Axis} from "./fourth-order.ts";
import {plots} from "./quartic-plots.ts";
import {timeline} from "./timeline.ts";
import "./curvature.css";

const cases=coefficients.map(quartic);
const coordinate=(v:number)=>number(v,3);
const height=(v:number)=>String(Number(v.toPrecision(5))).replaceAll("-","−");

export function mount(root:HTMLElement){
  root.innerHTML=`<section class="panel curvature">
    <div class="setup">
      <div><h2>f(x, y) = x² + ay⁴</h2><div id="coefficients" class="controls"></div></div>
      <div>
        <div class="controls math"><span>∇f(0, 0) = <span id="gradient"></span></span>
          <div class="controls">H(0, 0) =
            <div class="hessian" role="group" aria-label="Hessian at the origin"></div>
          </div>
        </div>
        <p class="note">Choose a diagonal entry to follow its axis.</p>
      </div>
    </div>
    <div class="charts line">
      <figure><figcaption class="eyebrow">Level curves</figcaption><div id="contour"></div>
        <p class="note" id="levels"></p></figure>
      <figure><figcaption class="eyebrow">Surface</figcaption><div id="solid"></div>
        <p class="note">The guide traces the full cut, including parts behind the surface.</p></figure>
      <figure><figcaption class="eyebrow">Vertical section</figcaption><div id="section"></div>
        <p class="math" id="law"></p></figure>
    </div>
    <p id="position" class="math"></p>
    <div id="scrub"></div>
    <div class="line"><h3 id="verdict"></h3><p id="proof"></p></div>
    <details class="line"><summary>Is the Hessian positive definite?</summary>
      <p>For a direction (u, v), the quadratic form is 2u². Its value is nonnegative, so the matrix is positive
      semidefinite. Positive definiteness would require a positive value in every nonzero direction.
      The direction (0, 1) gives zero. That’s where the fourth power matters.</p>
    </details>
  </section>`;
  const at=(s:string)=>root.querySelector<HTMLElement>(s)!;
  let q=cases[0]!;
  let axis:Axis="y";
  const tabs=cases.map(c=>button(at("#coefficients"),"a = "+number(c.a),()=>{q=c;update();}));
  const grid=at(".hessian");
  const directions=new Map<Axis,HTMLButtonElement>();
  at("#gradient").textContent="("+q.gradient.join(", ")+")";
  q.matrix.forEach((row,i)=>row.forEach((v,j)=>{
    const key=i===0?"x":"y";
    if(i===j){
      const b=button(grid,String(v),()=>{axis=key;update();});
      b.setAttribute("aria-label","Eigenvalue "+v+" along "+key);
      directions.set(key,b);
    }else{
      const cell=document.createElement("span");
      cell.textContent=String(v);
      grid.append(cell);
    }
  }));
  const select=plots(at("#contour"),at("#solid"),at("#section"));
  function prepare(){
    tabs.forEach((b,i)=>b.setAttribute("aria-pressed",String(cases[i]===q)));
    directions.forEach((b,key)=>b.setAttribute("aria-pressed",String(key===axis)));
    at("#law").textContent=axis==="x"?"f(x, 0) = x²":"f(0, y) = "+(q.a===1?"y⁴":q.a===0?"0":"−y⁴");
    at("#levels").textContent="Thin solid lines mark positive levels. "+(q.a===1?"Only the origin is at zero.":
      q.a===0?"The y-axis is at zero.":"Thin dashes mark negative levels. The two thick curves meet at height zero.");
    at("#verdict").textContent=q.verdict+" at the origin";
    at("#proof").textContent=q.a===1?"Both terms are nonnegative. They vanish together only at (0, 0).":
      q.a===0?"The value is never negative. Every point on the y-axis ties the origin.":
      "Arbitrarily close to the origin, the value is positive along x and negative along y.";
    return select(q,axis);
  }
  let trace=prepare();
  const readout=at("#position");
  function paint(p:number){
    const {x,y,z}=trace(2*p-1);
    const approx=Number(z.toPrecision(5))===Number(z.toPrecision(13))?" = ":" ≈ ";
    readout.textContent="f("+coordinate(x)+", "+coordinate(y)+")"+approx+height(z);
  }
  const player=timeline(at("#scrub"),{id:"curvature",label:"Point along the selected axis",durationMs:5500,
    stops:["−1","Origin","1"],initial:.875,paint,
    reading:b=>b===1?"All three have a horizontal tangent here.":"Measure the height above or below zero."});
  function update(){player.pause();trace=prepare();paint(player.position());}
  return {pause:player.pause,dispose(){player.dispose();root.replaceChildren();}};
}
