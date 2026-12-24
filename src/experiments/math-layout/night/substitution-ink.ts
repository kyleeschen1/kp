import { draw } from "../ink.ts";
import { integralFraction } from "../operators.ts";
import { layout, type Box } from "../layout.ts";
import { svg } from "./dom.ts";
import { numerators, separate, type Split } from "./substitution.ts";

const ease = (v: number) => v <= 0 ? 0 : v >= 1 ? 1 : v*v*(3-2*v);
const blend = (a: number,b: number,p: number) => a+(b-a)*p;
const em = 27;

// Separate the coefficient comparison from the integration step. The
// retained groups take up their own native numerator positions at the end.
export function alignment(host: HTMLElement, row: Split) {
  const ink = svg(host,"svg",{viewBox:"0 0 384 188", "aria-hidden":"true"});
  const left = 134, right = 306, mid = 231;
  const hasBoth = !!row.a && !!row.r;
  const dy = row.r < 0 ? "−" : "+";
  function put(box: Box, role: string, color: string) {
    const group = svg(ink,"g",{"data-part":role, color, fill:"currentColor"});
    const glyphs = svg(group,"g",{ transform:`translate(${-box.width*em/2} 0) scale(${em/1000})` });
    if (role === "remainder") svg(glyphs,"rect",{class:"unit-focus",x:-190,y:-880,
      width:box.width*1000+380,height:1060,rx:120,fill:"var(--warm)"});
    glyphs.append(...draw(box).children);
    return (x: number,y: number) => group.setAttribute("transform",`translate(${x} ${y})`);
  }
  const pin = separate(numerators[0]);
  put(layout("q′"),"label","var(--muted)")(23,34);
  put(layout(pin.numerator),"pin","var(--teal)")(left,34);
  svg(ink,"path",{ d:"M5 51H379", stroke:"var(--rule)" });
  const label = put(layout("N"),"label","var(--muted)");
  const name = ink.lastElementChild!;
  const part = (top: string, x: number, role: string,color: string) => {
    const box = layout(top);
    const move = put(box,role,color);
    // The numerator is already in flight. Keep that one owner and use the
    // same destination box as the static comparison for everything else.
    const base = layout(integralFraction(top,"q"));
    const held = (mark: Box["marks"][number]) => mark.id.startsWith("root.1.top.");
    const first = base.marks.find(held)!;
    const offset = (base.width/2 - first.x - box.width/2) * em;
    put({...base,marks:base.marks.filter(m => !held(m))},
      role + ".division",color);
    const frame = ink.lastElementChild!;
    return (start: number,s: number,t: number) => {
      move(blend(start,x,s),blend(94,151+first.y*em,t));
      // A division and integral are introduced together, only after both
      // parts of the numerator have their own column.
      frame.setAttribute("visibility", t === 0 ? "hidden" : "visible");
      frame.setAttribute("transform",`translate(${x+offset*t} ${blend(102,151,t)}) scale(${t})`);
    };
  };
  const a = row.a ? part(row.left,left,"match","var(--teal)") : undefined;
  const r = row.r ? part(String(Math.abs(row.r)),right,"remainder","var(--accent)") : undefined;
  const sign = hasBoth ? put(layout(dy),"sign","var(--accent)") : undefined;
  const width = row.a ? layout(row.left).width * em : 0;
  const start = 214 - (hasBoth ? 34 : 0);
  const description = `q prime equals 2x plus 2. ${row.numerator} equals ${row.left}${row.rest}.`;
  const integrals = [row.a ? row.left + " over q" : "", row.r ?
    (row.a ? row.r < 0 ? "minus " : "plus " : "") + Math.abs(row.r) + " over q" : ""].filter(Boolean);
  let entered: boolean | undefined;
  return (p: number) => {
    const s = ease(2*p), t = ease(2*p-1);
    if (entered !== (t > 0)) {
      entered = t > 0;
      host.setAttribute("aria-label",description + (entered ? " Integrate " + integrals.join(", ") + " with respect to x." : ""));
    }
    label(23,94);
    name.setAttribute("visibility",t > 0 ? "hidden" : "visible");
    a?.(start,s,t);
    r?.(a ? start+width/2+54 : start,s,t);
    sign?.(blend(start+width/2+23,mid,s),blend(94,151,t));
  };
}
