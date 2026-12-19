import "./theater.css";
import { RunningWatchGap, runSpeed } from "../ftc-running-watch.ts";
import { watchLights, type Thought } from "./lighting.ts";
import type { WatchInkFrame } from "./native.ts";
import type { Plot } from "./plot.ts";
import type { WatchFrame } from "./score.ts";

interface Box { x: number; y: number; w: number; h: number }

// Use the compositor's actual ink rectangles, including during the split.
// Reading DOM geometry for material clones would force layout on every seek.
function inkBox(ink: WatchInkFrame | undefined, accept: (id: string) => boolean): Box {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  if (ink) for (const track of ink.frames) {
    if (track.opacity <= 0) continue;
    const link = ink.links.find(item => item.trackId === track.trackId);
    if (!link || !accept(link.semanticEntityId)) continue;
    const r = track.expectedPaintRect ?? track.rect;
    left = Math.min(left, r.left);
    right = Math.max(right, r.left + r.width);
    top = Math.min(top, r.top);
    bottom = Math.max(bottom, r.top + r.height);
  }
  if (!(right > left && bottom > top))
    throw new RunningWatchGap("missing-target", "The watch could not locate the lit terms.");
  return { x: (left + right) / 2, y: (top + bottom) / 2, w: right - left, h: bottom - top };
}

export function mountTheater(pin: HTMLElement) {
  pin.dataset["theater"] = "";
  const group = pin.querySelector<HTMLElement>(".rw-group")!;
  const canvas = pin.ownerDocument.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) throw new RunningWatchGap("unsupported-motion", "The watch needs a canvas to light the paper.");
  const ctx = context;
  canvas.className = "rw-scrim";
  canvas.setAttribute("aria-hidden", "true");
  group.append(canvas);
  const title = group.querySelector<HTMLElement>(".rw-guide h3")!;
  const formula = group.querySelector<HTMLElement>(".rw-notation")!;
  const answer = group.querySelector<HTMLElement>(".rw-answer")!;
  let plot: Plot;
  let previous: WatchFrame | undefined;
  let lastThought: Thought;
  let lastRelease = -1;
  let lastReduced: boolean | undefined;
  let placement: ReturnType<typeof measure> | undefined;
  let shade: string;

  // The picture underneath stays full resolution. A soft mask only needs
  // one sample per CSS pixel, independent of the display's pixel ratio.
  function measure() {
    const base = group.getBoundingClientRect();
    if (canvas.width !== Math.round(base.width)) canvas.width = Math.round(base.width);
    if (canvas.height !== Math.round(base.height)) canvas.height = Math.round(base.height);
    const local = (node: Element): Box => {
      const r = node.getBoundingClientRect();
      return { x: r.left - base.left + r.width / 2, y: r.top - base.top + r.height / 2, w: r.width, h: r.height };
    };
    const stage = local(formula);
    const text = local(title);
    const phrase = local(title.querySelector("span") ?? title);
    const matrix = new DOMMatrix(getComputedStyle(title).transform);
    // Remove the entrance pose. A direct link can measure the line at a
    // different scale and elevation than a reader arriving by scrolling.
    const neutral = (r: Box) => ({
      x: text.x + (r.x - text.x) / matrix.a,
      y: text.y - matrix.f + (r.y - text.y) / matrix.d,
      w: r.w / matrix.a, h: r.h / matrix.d
    });
    const unit = parseFloat(getComputedStyle(group.ownerDocument.documentElement).fontSize);
    return { text: neutral(text), phrase: neutral(phrase), unit,
      caption: local(answer), left: stage.x - stage.w / 2, top: stage.y - stage.h / 2 };
  }

  function light({ x, y, w, h }: Box, power: number, margin: number) {
    if (!power) return;
    const rx = w * .72 + margin * 1.48, ry = h * .73 + margin * 1.25;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    ctx.globalAlpha = power;
    const feather = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    feather.addColorStop(0, "black");
    feather.addColorStop(.32, "black");
    feather.addColorStop(.55, "rgba(0,0,0,.8)");
    feather.addColorStop(.79, "rgba(0,0,0,.24)");
    feather.addColorStop(.94, "rgba(0,0,0,.025)");
    feather.addColorStop(1, "transparent");
    ctx.fillStyle = feather;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  return {
    measure(curve: Plot) {
      plot = curve;
      shade = getComputedStyle(canvas).color;
      previous = placement = undefined;
    },
    paint(frame: WatchFrame, thought: Thought, release: number, ink: WatchInkFrame | undefined, reduced: boolean) {
      if (frame === previous && thought === lastThought && release === lastRelease && reduced === lastReduced) return;
      const levels = watchLights(frame, thought, release);
      const moved = frame.id !== previous?.id || thought?.target !== lastThought?.target ||
        (frame.p === 1) !== (previous?.p === 1) || reduced !== lastReduced;
      lastReduced = reduced;
      previous = frame;
      lastThought = thought;
      lastRelease = release;
      if (!levels?.house) {
        placement = undefined;
        canvas.hidden = true;
        return;
      }
      canvas.hidden = false;
      if (moved || !placement) placement = measure();
      const { text, phrase, caption, left, top, unit } = placement;
      ctx.globalCompositeOperation = "copy";
      ctx.globalAlpha = levels.house * .4;
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.globalCompositeOperation = "destination-out";
      ctx.globalAlpha = 1;
      const lift = reduced ? 0 : (1 - (thought?.arrival ?? 1)) * 1.6 * unit;
      light({ ...text, y: text.y + lift }, levels.heading, 24);
      light(phrase, levels.phrase, 18);
      light(caption, levels.answer, 20);
      ctx.save();
      ctx.translate(left, top);
      if (levels.group) light(inkBox(ink, id => ["subtract", "out", "old-common", "take-common",
        "open-old", "close-old", "join-old"].includes(id)), levels.group, 20);
      if (levels.pair) for (const id of ["new-common", "old-common"]) {
        light(inkBox(ink, name => name === id), levels.pair, 23);
      }
      if (levels.equation) light(inkBox(ink, () => true), levels.equation, 20);
      const { comparison, reading } = frame;
      const a = plot.x(comparison.next.start), b = plot.x(reading.end);
      const base = plot.y(0);
      const roof = plot.y(runSpeed((comparison.next.start + reading.end) / 2));
      light({ x: (a + b) / 2, y: (roof + base) / 2, w: b - a, h: base - roof }, levels.area, 25);
      if (levels.edges) for (const strip of [comparison.outgoing, comparison.incoming]) {
        const t = (strip.start + strip.end) / 2;
        const y = plot.y(runSpeed(t));
        light({ x: plot.x(t), y: (base + y) / 2, w: 12, h: base - y }, levels.edges, 25);
      }
      ctx.restore();
    },
    dispose() { canvas.remove(); }
  };
}
