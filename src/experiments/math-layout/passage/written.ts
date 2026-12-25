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

// A live number readout supplies its own changing accessible name. Its
// digit template must not publish placeholder zeros as a second reading.
export function equationSvg(n:Notation,values=false){
  const box=typeset(n);
  const h=box.rise+box.depth;
  const paths=box.marks.map(m=>{
    if(m.kind!=="glyph"||m.assembly)throw new LayoutGap(m.id,"The composition needs a simple, complete outline.");
    const s=m.size/face.units;
    const id=m.roles[0];
    const role=values&&id&&/^[a-z]+$/.test(id)?` data-value="${id}"`:"";
    return `<path${role} transform="translate(${m.x} ${m.y}) scale(${s} ${-s})" d="${outline(m.glyph.id,m.id)}"/>`;
  });
  return `<svg aria-hidden="true" width="${box.width}em" height="${h}em" viewBox="0 ${-box.rise} ${box.width} ${h}" fill="currentColor">${paths.join("")}</svg>`;
}
