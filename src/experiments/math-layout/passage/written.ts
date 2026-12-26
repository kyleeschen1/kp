import type { Notation } from "../cases.ts";
import { mathML } from "../face/reading.ts";
import { typeset } from "../face/typeset.ts";
import { face } from "../face/math-face.ts";
import { outline } from "../face/outlines.ts";
import { LayoutGap } from "../layout-values.ts";

// Use the same natural widths as the moving ink. Reserve one reading in the
// document for assistive technology, including when enhancement never starts.
export function written(n:Notation,values=false){
  return `${equationSvg(n,values)}
    <span class="native-reading">${mathML(n)}</span>`;
}

// Inline notation uses the same glyphs as the display, with its measured
// depth below the text baseline. Keep the semantic reading in the line.
export function inlineMath(n:Notation){
  const box=typeset(n);
  return `<span class="inline-math">${render(box,false,true)}<span class="native-reading">${mathML(n,false)}</span></span>`;
}

// A live number readout supplies its own changing accessible name. Its
// digit template must not publish placeholder zeros as a second reading.
export function equationSvg(n:Notation,values=false){
  return render(typeset(n),values,false);
}

function render(box:ReturnType<typeof typeset>,values:boolean,inline:boolean){
  const align=inline?` style="vertical-align:${-box.depth}em"`:"";
  const h=box.rise+box.depth;
  const paths=box.marks.map(m=>{
    // A fraction rule is complete ink in its own right. Joined radical
    // roofs and delimiter assemblies still need the connector renderer.
    if(m.kind==="rule"&&m.symbol==="fraction bar"&&!m.assembly){
      const height=m.height*m.size;
      return `<rect x="${m.x}" y="${m.y-height/2}" width="${m.width*m.size}" height="${height}"/>`;
    }
    if(m.kind!=="glyph"||m.assembly)throw new LayoutGap(m.id,"The composition needs a simple, complete outline.");
    const s=m.size/face.units;
    const id=m.roles[0];
    const role=values&&id&&/^[a-z]+$/.test(id)?` data-value="${id}"`:"";
    const parameter=values&&m.symbol==="θ"?' data-parameter="theta"':"";
    return `<path${role}${parameter} transform="translate(${m.x} ${m.y}) scale(${s} ${-s})" d="${outline(m.glyph.id,m.id)}"/>`;
  });
  return `<svg${align} aria-hidden="true" width="${box.width}em" height="${h}em" viewBox="0 ${-box.rise} ${box.width} ${h}" fill="currentColor">${paths.join("")}</svg>`;
}
