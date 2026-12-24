// A browser strut or SVG viewport describes allocated space. Keeping this
// separate from glyph ink lets both comparison sheets share a baseline.
export function referenceSlot(ink:HTMLElement,em:number,id:string){
  const rect = ink.getBoundingClientRect();
  const baseline = ink.querySelector(".pin")!.getBoundingClientRect().top;
  const boxes = [...ink.querySelectorAll(":scope > svg, :scope > .katex > .katex-html > .base > .strut")]
    .map(b => b.getBoundingClientRect());
  const rise = (baseline - Math.min(...boxes.map(b => b.top))) / em;
  const depth = (Math.max(...boxes.map(b => b.bottom)) - baseline) / em;
  const width = rect.width / em;
  if (!Number.isFinite(rise + depth) || width <= 0) throw new Error("No layout bounds for " + id);
  return { rise, depth, width, offset: (baseline - rect.top) / em };

}
