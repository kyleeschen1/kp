import { monoAxis, monoMetrics } from "./mono-control.ts";
import metricData from "katex/src/fontMetricsData.js";
import type { CharacterMetricsTuple } from "katex/src/types/fonts.ts";
import type { Notation } from "./cases.ts";
import { integral, integralAdvance, operators, type LargeOperator } from "./operators.ts";
import { LayoutGap, thickness, opticalSize, type OpticalScale } from "./layout-values.ts";
export { LayoutGap, thickness } from "./layout-values.ts";

// All lengths are in em. Positive y runs down from the local baseline.
// The metrics module contains numbers only. No DOM or rendered TeX is read.
type Face = "Main-Regular" | "Math-Italic" | "Size1-Regular" | "Size2-Regular" | "Size3-Regular" | "Size4-Regular";
type ControlFace = "KP-Mono";
type Tables = Record<Face, Record<number, CharacterMetricsTuple>>;

// KaTeX ships the metrics as an ES default in a CommonJS package. Bundler
// and NodeNext consumers can see different module wrappers around the table.
function fontTables(data: Tables | { default: Tables }): Tables {
  return "Main-Regular" in data ? data : data.default;
}
const metrics = fontTables(metricData);
type Style = "display" | "text" | "script" | "small";
const scale = { display: 1, text: 1, script: .7, small: .5 };
const script = (s: Style) => s === "small" || s === "script" ? "small" : "script";
const axis = .25;
const sizes: Face[] = ["Main-Regular", "Size1-Regular", "Size2-Regular", "Size3-Regular", "Size4-Regular"];

export type Mark = { id: string; x: number; y: number; size: number; occurrence?: string } &
  ({ kind: "glyph"; face: Face | ControlFace; char: string } | { kind: "rule"; width: number });
export type Box = { width: number; rise: number; depth: number; marks: Mark[] };

function measure(face: Face | ControlFace, char: string, id: string) {
  if (face === "KP-Mono") return monoMetrics(char, id);
  const tuple = metrics[face][char.charCodeAt(0)];
  if (!tuple) throw new LayoutGap(id, "Missing " + face + " metrics for " + char);
  return tuple;
}

export function glyphHeight(m: Mark) {
  if (m.kind !== "glyph") throw new LayoutGap(m.id, "Expected a glyph for the factor.");
  const [depth, rise] = measure(m.face, m.char, m.id);
  return (rise + depth) * m.size;
}

function glyph(id: string, char: string, face: Face | ControlFace = /[a-zπσμ]/i.test(char) ? "Math-Italic" : "Main-Regular",
  occurrence?: string) {
  const [depth, rise, correction, , advance] = measure(face, char, id);
  const mark: Mark = { kind: "glyph", id, face, char, x: 0, y: 0, size: 1,
    ...(occurrence === undefined ? {} : { occurrence }) };
  return { width: advance + correction, rise, depth, marks: [mark] };
}

function rule(id: string, width: number): Box {
  return { width, rise: thickness / 2, depth: thickness / 2,
    marks: [{ id, kind: "rule", x: 0, y: 0, width, size: 1 }] };
}

// The table experiment needs roman headers with real word spaces. Keep
// them outside the math atom classifier and its operator spacing.
export function tableLabel(text: string, id: string): Box {
  const parts: Placement[] = [];
  let x = 0;
  for (const [i,char] of [...text].entries()) {
    const cell = glyph(id+"."+i,char,"Main-Regular");
    parts.push([cell,x,0]);
    x += cell.width;
  }
  return pack(x,parts);
}

function scaled(box: Box, k: number): Box {
  if (k === 1) return box;
  return {
    width: k * box.width, rise: k * box.rise, depth: k * box.depth,
    marks: box.marks.map(m => ({ ...m, size: k * m.size, x: k * m.x, y: k * m.y }))
  };
}

type Placement = [box: Box, x: number, y: number];
function pack(width: number, placements: Placement[]): Box {
  let rise = 0, depth = 0;
  const marks: Mark[] = [];
  for (const [box, x, y] of placements) {
    rise = Math.max(rise, box.rise - y);
    depth = Math.max(depth, box.depth + y);
    for (const m of box.marks) marks.push({ ...m, x: x + m.x, y: y + m.y });
  }
  return { width, rise, depth, marks };
}

const components = new Map([
  ["(", "⎛⎜⎝"], [")", "⎞⎟⎠"], ["[", "⎡⎢⎣"], ["]", "⎤⎥⎦"], ["√", "\ue001\ue000⎷"]
]);

function assembled(id: string, sign: string, extent: number) {
  const pieces = components.get(sign);
  if (!pieces || !Number.isFinite(extent) || extent > 30)
    throw new LayoutGap(id, "Expected a known enclosure with a finite span up to 30 em.");
  const part = (name: string, index: number) => glyph(id + "." + name, pieces[index]!, "Size4-Regular");
  const top = part("cap", 0), middle = part("stem", 1), bottom = part("foot", 2);
  const height = (b: Box) => b.rise + b.depth;
  const base = height(top) + height(bottom);
  // Shape ends keep their native size. Shorten the pitch, never the
  // pieces, so fractional pixel positions leave no transparent seam.
  const count = Math.max(0, Math.ceil((extent - base + .02) / (height(middle) - .04)));
  const span = Math.max(base - .02, extent);
  const rise = span / 2 + axis, start = height(top) - rise;
  const parts: Placement[] = [[top, 0, top.rise - rise], [bottom, 0, span - rise - bottom.depth]];
  for (let i = 0; i < count; i++) {
    const center = start + (span - base) * (i + .5) / count;
    parts.push([part("stem" + i, 1), 0, center + (middle.rise - middle.depth) / 2]);
  }
  return pack(top.width, parts);
}

function sized(id: string, char: string, extent: number, extend: boolean): Box {
  for (const face of sizes) {
    const candidate = glyph(id, char, face);
    if (candidate.rise + candidate.depth >= extent) return candidate;
  }
  if (extend) return assembled(id, char, extent);
  throw new LayoutGap(id, "Unsupported above 3 em. This size needs an assembled delimiter.");
}

function fenced(id: string, pair: "()" | "[]", inner: Box, extend: boolean) {
  // Balance the fences on the math axis even for an asymmetric body.
  const span = 2 * Math.max(inner.rise - axis, inner.depth + axis);
  const extent = Math.max(span * .901, span - .5);
  const l = sized(id + ".left", pair[0]!, extent, extend), r = sized(id + ".right", pair[1]!, extent, extend);
  const x = l.width + inner.width;
  return pack(x + r.width, [[l, 0, 0], [inner, l.width, 0], [r, x, 0]]);
}

function fraction(id: string, top: Box, bottom: Box, display: boolean, axis: number) {
  const w = Math.max(top.width, bottom.width);
  const gap = thickness * (display ? 3.5 : 1.5);
  const up = Math.max(display ? .677 : .394, top.depth + axis + gap);
  const down = Math.max(display ? .686 : .345, bottom.rise - axis + gap);
  const center = (b: Box) => .12 + (w - b.width) / 2;
  return pack(w + .24, [[top, center(top), -up], [bottom, center(bottom), down],
    [rule(id + ".bar", w), .12, -axis]]);
}

function radical(id: string, body: Box, index: Box | undefined, display: boolean, extend: boolean) {
  const gap = display ? .15 : .08;
  const hook = sized(id + ".hook", "√", body.rise + body.depth + gap, extend);
  const extra = hook.rise + hook.depth - body.rise - body.depth - gap;
  const roof = body.rise + gap + extra / 2;
  const overhang = index ? Math.max(0, index.width - .52) : 0;
  const x = overhang + hook.width;
  const parts: Placement[] = [[hook, overhang, hook.rise - roof], [body, x, 0],
    [rule(id + ".roof", body.width + .03), x - .03, -roof + thickness / 2]];
  if (index) parts.push([index, overhang + .52 - index.width, -roof + .38 * (hook.rise + hook.depth)]);
  return pack(x + body.width, parts);
}

function scripts(base: Box, sup: Box | undefined, sub: Box | undefined, display: boolean,
  drop = { upper: .38, lower: .05 }) {
  const first = base.marks[0];
  const correction = base.marks.length === 1 && first?.kind === "glyph"
    ? measure(first.face, first.char, first.id)[2] : 0;
  const up = Math.max(display ? .413 : .363, base.rise - drop.upper, (sup?.depth ?? 0) + .11);
  const down = Math.max(sup ? .247 : .15, base.depth + drop.lower,
    sup && sub ? sub.rise + sup.depth + .16 - up : 0);
  const parts: Placement[] = [[base, 0, 0]];
  if (sup) parts.push([sup, base.width, -up]);
  if (sub) parts.push([sub, base.width - correction, down]);
  return pack(base.width + Math.max(sup?.width ?? 0, (sub?.width ?? 0) - correction) + .05, parts);
}

function largeOperator(id: string, item: LargeOperator, style: Style, upper?: Box, lower?: Box) {
  const display = style === "display";
  const char = operators[item.operator], face = display ? "Size2-Regular" : "Size1-Regular";
  const [, , italic, , advance] = measure(face, char, id);
  const sign = glyph(id + ".sign", char, face);
  sign.width = integralAdvance(item.operator, display, advance) + italic;
  const centered = pack(sign.width, [[sign, 0, (sign.rise - sign.depth) / 2 - axis]]);
  if (!lower && !upper) return centered;
  const stack = item.limits ? item.limits === "stack" : display && !integral(item.operator);
  if (!stack) {
    const ratio = scale[script(style)] / scale[style];
    return scripts(centered, upper, lower, display, {
      upper: (scale[style] === 1 ? .353 : .494) * ratio,
      lower: (scale[style] === 1 ? .071 : .1) * ratio
    });
  }
  // The italic operator's upper and lower attachments are on opposite
  // sides of its axis. Reserve room for both even with asymmetric limits.
  const left = Math.min(-centered.width / 2, upper ? (italic - upper.width) / 2 : 0,
    lower ? (-italic - lower.width) / 2 : 0);
  const right = Math.max(centered.width / 2, upper ? (italic + upper.width) / 2 : 0,
    lower ? (-italic + lower.width) / 2 : 0);
  const parts: Placement[] = [[centered, -left - centered.width / 2, 0]];
  if (upper) parts.push([upper, (italic - upper.width) / 2 - left,
    -centered.rise - Math.max(.111 + upper.depth, .2)]);
  if (lower) parts.push([lower, (-italic - lower.width) / 2 - left,
    centered.depth + Math.max(.166 + lower.rise, .6)]);
  const result = pack(right - left, parts);
  return { ...result, rise: result.rise + (upper ? .1 : 0), depth: result.depth + (lower ? .1 : 0) };
}

// The opt-in bracket assembly uses precisely the same row placements
// and struts as the fixed-size comparison sheet.
export function matrixBody(id: string, rows: Box[][]) {
  const first = rows[0];
  if (!first?.length || rows.some(r => r.length !== first.length))
    throw new LayoutGap(id, "Expected a nonempty rectangular matrix.");
  const widths = first.map((_, j) => Math.max(...rows.map(r => r[j]!.width)));
  const parts: Placement[] = [];
  let y = 0;
  for (const cells of rows) {
    y += Math.max(.84, ...cells.map(b => b.rise));
    let x = 0;
    cells.forEach((b, j) => {
      parts.push([b, x + (widths[j]! - b.width) / 2, y]);
      x += widths[j]! + 1;
    });
    y += Math.max(.36, ...cells.map(b => b.depth));
  }
  const center = y / 2 + axis;
  const body = pack(widths.reduce((a, b) => a + b + 1), parts.map(([b, x, v]) => [b, x, v - center]));
  return { ...body, rise: center, depth: y - center };
}

export function bracketPart(id:string, char:"⎡"|"⎢"|"⎣"|"⎤"|"⎥"|"⎦") {
  return glyph(id,char,"Size4-Regular");
}

export type { OpticalScale } from "./layout-values.ts";
type Context = { face?: ControlFace | undefined; optics: OpticalScale; depth: number; extend: boolean };

function sizeAt(style: Style, { optics, depth }: Context) {
  return opticalSize(scale[style],optics,depth,scale.small);
}

function sequence(items: Notation[], style: Style, path: string, ctx: Context): Box {
  const { face } = ctx;
  type Owner={id:string;instance:string};
  const atoms:{atom:Notation;id:string;occurrence:string|undefined;owner:Owner|undefined}[]=[];
  // An annotation records an address, never an atom boundary. Flatten
  // only horizontal rows. Fractions and scripts still own their children.
  function walk(parts:Notation[],base:string,owner?:Owner){
    let index=0;
    for(const item of parts.flatMap<Notation>(n=>typeof n==="string"?[...n]:[n])){
      const id=base+"."+index++;
      let n=item,current=owner;
      while(typeof n!=="string"&&"part" in n){
        const instance=n.instance??n.part;
        if([n.part,instance].some(v=>!v.trim()||v.includes("::")))throw new LayoutGap(id,"Expected a named part without ::.");
        current={id,instance};n=n.notation;
      }
      if(typeof n!=="string"&&"row" in n)walk(n.row,id,current);
      else if(n!==item&&(typeof n==="string"||"glyph" in n))walk([n],id,current);
      else if(typeof n!=="string"&&"glyph" in n)atoms.push({atom:n.glyph,id,occurrence:n.occurrence,owner:current});
      else atoms.push({atom:n,id,occurrence:undefined,owner:current});
    }
  }
  walk(items,path);
  const parts: Placement[] = [];
  let x = 0, previous = "start";
  atoms.forEach(({atom,id,occurrence,owner}, i) => {
    if (typeof atom === "string" && atom.length !== 1)
      throw new LayoutGap(occurrence ?? id, "Expected one glyph per occurrence.");
    const box = typeof atom === "string" ? glyph(id, atom === "-" ? "−" : atom, face, occurrence) :
      compose(atom, style, id, ctx);
    if(owner)box.marks=box.marks.map(m=>m.occurrence?m:{...m,occurrence:owner.instance+"::"+m.id.slice(owner.id.length)});
    const glue=(item:Notation|undefined)=>item!==undefined&&typeof item!=="string"&&"space" in item;
    if(glue(atom)){parts.push([box,x,0]);x+=box.width;return;}
    let j=i+1;
    while(glue(atoms[j]?.atom))j++;
    const next=atoms[j]?.atom;
    // At a group boundary or after another operator, a sign is unary.
    const cls = atom === "=" ? "relation" : atom === "(" ? "open" :
      (atom === "-" || atom === "−" || atom === "+")
        ? previous === "ordinary" && next && next !== ")" && next !== "=" ? "binary" : "sign"
        : typeof atom !== "string" && ("sumFrom" in atom || "operator" in atom || "fn" in atom)
          ? "operator" : "ordinary";
    if (i && scale[style] === 1) {
      const pair = [previous, cls];
      x += pair.includes("relation") ? 5 / 18 : pair.includes("binary") ? 4 / 18 :
        pair.includes("operator") && cls !== "open" && previous !== "open" ? 3 / 18 : 0;
    }
    parts.push([box, x, 0]);
    x += box.width;
    previous = cls;
  });
  return pack(x, parts);
}

export function layout(n: Notation, style: Style = "display", path = "root", face?: ControlFace): Box {
  return compose(n, style, path, { face, optics:"standard", depth:0, extend:false });
}

export function opticalLayout(n: Notation, style: Style, optics: OpticalScale) {
  return compose(n, style, "root", { optics, depth:0, extend:true });
}

function compose(n: Notation, style: Style, path: string, ctx: Context): Box {
  const { face } = ctx;
  const display = style === "display";
  // Reflow at natural sizes first. Only an actual radicand or fenced
  // interior deepens optical nesting. Expressions and rows do not.
  const inside = () => ({ ...ctx, depth:ctx.depth + 1 });
  const child = (name: string, part: Notation, target: Style = style, next = ctx) =>
    scaled(compose(part, target, path + "." + name, next), sizeAt(target, next) / sizeAt(style, ctx));
  if (typeof n !== "string" && "part" in n) {
    const instance=n.instance??n.part;
    if ([n.part,instance].some(label=>!label.trim()||label.includes("::"))) throw new LayoutGap(path, "Expected a named part without ::.");
    const box = compose(n.notation,style,path,ctx);
    // Inner roles take precedence. Addresses survive a move into another
    // fraction or row because they are local to the named part.
    return { ...box, marks:box.marks.map(m=>m.occurrence ? m :
      { ...m, occurrence:instance+"::"+m.id.slice(path.length) }) };
  }
  if (typeof n === "string" || "glyph" in n || "row" in n)
    return sequence(typeof n !== "string" && "row" in n ? n.row : [n], style, path, ctx);
  if ("numerator" in n) {
    const inner = display ? "text" : script(style);
    return fraction(path, child("top", n.numerator, inner), child("bottom", n.denominator, inner), display,
      face ? monoAxis : axis);
  }
  if (face) throw new LayoutGap(path, "The mono control covers rows and fractions only.");
  if ("space" in n) return pack(3 / 18, []);
  if ("namedOperator" in n||"upright" in n)
    throw new LayoutGap(path,"Use KP Equation for limits and upright differentials.");
  if ("fn" in n) return tableLabel(n.fn, path);
  if ("operator" in n) return largeOperator(path, n, style,
    n.upper ? child("upper", n.upper, script(style)) : undefined,
    n.lower ? child("lower", n.lower, script(style)) : undefined);
  if ("root" in n) return radical(path, child("body", n.root, style, inside()),
    n.index ? child("index", n.index, "small") : undefined, display, ctx.extend);
  if ("phantom" in n) return { ...child("space", n.phantom), marks: [] };
  if ("fenced" in n) throw new LayoutGap(path, "Use the independent math face for explicit delimiter pairs.");
  if ("parentheses" in n) return fenced(path, "()", child("inside", n.parentheses, style, inside()), ctx.extend);
  if ("matrix" in n) return fenced(path, "[]", matrixBody(path, n.matrix.map((r, i) =>
    r.map((cell, j) => child("cell" + i + "." + j, cell, "text")))), ctx.extend);
  if ("base" in n) return scripts(child("base", n.base),
    n.sup ? child("sup", n.sup, script(style)) : undefined,
    n.sub ? child("sub", n.sub, script(style)) : undefined, display);
  return largeOperator(path, { operator: "sum" }, style,
    child("upper", n.to, script(style)), child("lower", n.sumFrom, script(style)));
}
