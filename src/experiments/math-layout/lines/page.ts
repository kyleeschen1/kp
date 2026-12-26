import {palette} from "../parabola/source.ts";
import {fields} from "../materials/model.ts";
import {equationSvg} from "../passage/written.ts";
import {typeset} from "../face/typeset.ts";
import {row} from "../course/catalog.ts";
import type {Notation} from "../cases.ts";
import {descriptions,geometry,height,initial,inks,input,options,type Setting} from "./model.ts";

const labels:Record<string,string>={
  thin:"0.15 px",none:"None",ivory:"Warm ivory",soft:"Soft",aged:"Aged",
  small:"Small slanted",fine:"Fine",previous:"Previous"
};
function control(key:Setting,title:string){
  const choices=options[key].map(value=>{
    const ink=key==="ink"?Object.entries(inks).find(([name])=>name===value)?.[1]:undefined;
    const sample=ink?`<i aria-hidden="true" style="background:${ink}"></i>`:"";
    return `<label><input type="radio" name="${key}" value="${value}" ${initial[key]===value?"checked":""}>
      <span>${sample}${labels[value]??(value.charAt(0).toUpperCase()+value.slice(1))}</span></label>`;
  });
  return `<div class="options ${key}" role="radiogroup" aria-label="${title}">
    <span class="caption">${title}</span><div>${choices.join("")}</div>
  </div>`;
}

// Shear in the local frame of the label. Centering from the typeset
// metrics leaves the anchor fixed across all numeral treatments.
function numeral(value:Notation,x:number,y:number,kind:string){
  const box=typeset(value);
  const transform=`translate(${-box.width/2}em,${-(box.rise+box.depth)/2}em)`;
  return `<g class="number ${kind}" transform="translate(${x} ${y})">
    <g class="digits"><g style="transform:${transform}">${equationSvg(value)}</g></g>
  </g>`;
}
function drawing(){
  const {width,height:h,o,curve,mark,point}=geometry();
  // Break the grid at its readings. Restore the short missing segments
  // wherever the scale stays hidden in the quantitative view.
  let grid="",joins="",ticks="",scale="";
  for(let i=-6;i<=6;i++){
    if(!i)continue;
    const {x}=point(i,0);
    grid+=`M${x} 0V${o.y+8}M${x} ${o.y+36}V${h}`;
    if(i!==input)joins+=`M${x} ${o.y+8}v28`;
    ticks+=`M${x} ${o.y-4}v8`;
    scale+=numeral(String(i),x,o.y+22,i===input?"selected":"extra");
  }
  for(let i=-2;i<=4;i++){
    if(!i)continue;
    const {y}=point(0,i);
    grid+=`M0 ${y}H${o.x-42}M${o.x-4} ${y}H${width}`;
    if(i!==height)joins+=`M${o.x-42} ${y}h38`;
    ticks+=`M${o.x-4} ${y}h8`;
    scale+=numeral(String(i),o.x-21,y,i===height?"selected":"extra");
  }
  scale+=numeral("0",o.x-20,o.y+22,"extra");
  const pair=row("("+input+",",{space:"thin"},String(height)+")");
  return `<svg class="plot" viewBox="0 0 ${width} ${h}" preserveAspectRatio="xMidYMid slice"
      role="img" aria-label="${descriptions.qualitative}">
    <path class="grid measured" d="${grid}"/>
    <path class="grid joins" d="${joins}"/>
    <path class="axes vertical" d="M${o.x} ${h}V8"/>
    <path class="axes horizontal" d="M0 ${o.y}H${width-8}"/>
    <path class="arrow" d="M${o.x} 0l-4 11h8Z"/>
    <path class="arrow right" d="M${width} ${o.y}l-11 -4v8Z"/>
    <path class="ticks extra" d="${ticks}"/>
    <path class="guide measured" d="M${o.x} ${mark.y}H${mark.x}V${o.y}"/>
    <path class="curve" d="${curve}"/>
    <g class="letter x" transform="translate(678 220)">${equationSvg("x")}</g>
    <g class="letter y" transform="translate(371 11)">${equationSvg("y")}</g>
    <g class="letter function" transform="translate(532 14)">${equationSvg("f(x)")}</g>
    <g class="measured">
      <circle cx="${mark.x}" cy="${mark.y}" r="4.75"/>
      ${numeral(pair,mark.x+49,mark.y-19,"pair")}
      ${scale}
    </g>
  </svg>`;
}
export function linesPage(){
  const figure=drawing();
  const colors=Object.entries({...palette,ink:inks[initial.ink]}).map(([name,val])=>"--"+name+":"+val).join(";");
  const article=`<form aria-label="Graph comparison">
    <header><h1>Cartesian lines</h1>${control("detail","Detail")}${control("field","Background")}</header>
    <main>${fields.map(f=>`<figure data-paper="${f.name.toLowerCase()}" style="--ground:${f.color}">
      <div class="sheet">${figure}</div>
      <figcaption>${f.name}</figcaption>
    </figure>`).join("")}</main>
    <footer>
      ${control("lines","Line weight")}
      ${control("stroke","Label stroke")}
      ${control("ink","Ink")}
      ${control("numbers","Numerals")}
    </footer>
  </form>`;
  return {article,colors};
}
