import {equationSvg,inlineMath as math} from "../passage/written.ts";
import {typeset} from "../face/typeset.ts";
import {parabolaPage} from "../parabola/page.ts";
import {palette} from "../parabola/source.ts";
import {exp,row} from "../course/catalog.ts";
import {columns,effects,fields,pigments,regions,states,type Field} from "./model.ts";
import {saddle} from "./surface.ts";

function label(text:string,x:number,y:number,size:number){
  const box=typeset(text);
  return `<g font-size="${size}" transform="translate(${x-size*box.width/2} ${y-size*(box.rise+box.depth)/2})">
    ${equationSvg(text)}</g>`;
}
function rectangle(){
  const parts=regions();
  const [base]=parts;
  const pieces=parts.map(({id,label:text,x,y,w,h,size})=>{
    const ticks=id==="base"?label("u",x+w/2,y+h+48,42)+label("v",x-42,y+h/2,42)
      :id==="strip-v"?label("Δv",base.x-42,y+h/2,33)
      :id==="strip-u"?label("Δu",x+w/2,base.y+base.h+48,33):"";
    return `<g data-entity="area.${id}" class="${id} ${id==="corner"?"subject":"context"}">
      <rect x="${x}" y="${y}" width="${w}" height="${h}"/>
      ${label(text,x+w/2,y+h/2,size)}${ticks}
    </g>`;
  }).join("");
  return `<div class="passage">
    <div class="prose">
      <p>Consider a rectangle with side lengths ${math("u")} and ${math("v")}. Its area is ${math("uv")}.</p>
      <p>If both side lengths increase, the additional area consists of two strips and a corner.</p>
    </div>
    <svg class="area drawing" viewBox="0 0 762 714" role="img"
      aria-label="The two strips have areas u times delta v and v times delta u. The corner has area delta u times delta v.">
      ${pieces}
    </svg>
  </div>`;
}

function swatches(){
  return `<ul class="inks" aria-label="Pigments">${Object.entries(pigments).map(([name,[ink,wash]])=>
    `<li style="--pigment:${ink};--wash:${wash}" title="${ink} on ${wash}">
      <button type="button" data-ink="${name}" disabled aria-pressed="false">
        <span class="band"></span><span>${name}</span><small>${ink}</small>
      </button></li>`).join("")}</ul>
    <div class="try" hidden><span>Try an ink on all three drawings.</span>
      <button type="button" data-ink="">Reset ink</button></div>`;
}
function pair(name:string,description:string,body:(f:Field)=>string){
  return `<section id="${name}" aria-label="${description}">${fields.map(field=>
    `<div class="sample" data-ground="${field.id}" style="--ground:${field.color}">
      <div class="leaf">
        <div class="rubric"><span>${description}</span><span>${field.name} · ${field.color}</span></div>
        ${body(field)}
      </div>
    </div>`).join("")}</section>`;
}
function controls(){
  const choices=(key:string,items:readonly string[])=>items.map((item,i)=>
    `<label><input type="radio" name="${key}" value="${item}" ${i===0?"checked":""}><span>${item}</span></label>`).join("");
  return `<header><div class="bar">
    <h1>Ink and surface</h1>
    <form hidden aria-label="Compare materials">
      <div role="radiogroup" aria-label="Attention">${choices("state",states)}</div>
      <div class="effects">${effects.map(name=>`<label><input type="checkbox" name="${name}" value="1"><span>${name}</span></label>`).join("")}</div>
      <div role="radiogroup" aria-label="Background">${choices("field",columns)}</div>
    </form>
  </div></header>`;
}
export function materialsPage(){
  const colors=Object.entries({...palette,...Object.fromEntries(Object.entries(pigments)
    .flatMap(([name,[ink,wash]])=>[[name,ink],[name+"-wash",wash]]))}).map(([k,v])=>"--"+k+":"+v).join(";");
  const article=controls()+`<main id="reading">
    ${pair("rectangle","Product rule",rectangle)}
    ${pair("pigments","Wash and ink",swatches)}
    ${pair("parabola","Parabola",f=>parabolaPage(`${f.id}-`).drawing)}
    ${pair("surface","Saddle section",()=>`<div class="spatial">${saddle()}
      <p>${math(row("4z","=",exp("x"),"-",exp("y")))}${math("y=1")}</p></div>`)}
  </main>`;
  return {colors,article};
}
