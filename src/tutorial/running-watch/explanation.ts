import { meanings, type WatchTarget } from "./attention.ts";
import { type Evidence, type Witness } from "./evidence.ts";
import { oneEdge } from "./one-edge.ts";
import { fixed, seconds } from "./plot.ts";
import { score, watchFrame, type WatchFrame } from "./score.ts";

export function evidenceFrame(w: Witness): WatchFrame {
  if (w.kind === "mark") return w.source;
  const reading = w.reading;
  if (w.kind === "finite") return {
    ...watchFrame("ten", 0), reading, comparison: w.comparison, focus: ["outgoing", "incoming"]
  };
  return { ...watchFrame(reading.width === score.width ? "predict" : "explain", 1), reading };
}

function explainMark(target: WatchTarget, frame: WatchFrame): string {
  const { reading: r, comparison: c, id, p } = frame;
  const now = seconds(r.end), start = seconds(r.start);
  const { sample, x, h } = oneEdge(frame);
  switch (target) {
    case "remove": return `At ${now} s you’re gaining ${fixed(r.now)} m/s. The left edge discards ${fixed(r.earlier)} m/s. That’s why the second speed is subtracted.`;
    case "earlier": return `This minus locates a time. Go back ${r.width} seconds from ${now} to reach second ${start}. The other minus subtracts a speed.`;
    case "upper": return id === "total" || ["increment", "zoom", "level", "divide", "quotient", "secant", "narrow", "limit", "derivative"].includes(id)
      ? `The marked instant x is second ${x}. Its speed is ${fixed(r.now)} m/s. We’re asking how fast the distance up to that time is changing.`
      : `The upper endpoint is now, second ${now}. The speed there is ${fixed(r.now)} m/s. That’s how fast new distance comes in.`;
    case "lower": return `Second ${start} is exactly ${r.width} seconds before ${now}. Its height, ${fixed(r.earlier)} m/s, tells how fast distance drops out.`;
    case "outgoing": return `The ${seconds(c.h)}-second strip starting at ${start} s holds ${fixed(c.outgoing.area)} metres. It drops out because the watch moves forward.`;
    case "incoming": return `From second ${now} to ${seconds(c.next.end)} you add ${fixed(c.incoming.area)} metres. Only the incoming strip is new.`;
    case "common": return `Both intervals count ${fixed(c.common.area)} metres between ${seconds(c.common.start)} and ${now} s. Subtracting the totals cancels exactly that distance.`;
    case "window": return id === "rectangle" ? "The horizontal length is time. Each second at 3 m/s adds 3 metres. At two seconds the area is 6 metres."
      : id === "total" ? `F counts every metre since the start. At second ${now} that’s ${fixed(oneEdge(frame).distance)} metres.`
      : `From second ${start} to ${now} you cover ${fixed(r.distance)} metres. Divide by ${r.width} seconds to get ${fixed(r.mean)} m/s.`;
    case "speed": return `At second ${now}, your speed is ${fixed(r.now)} m/s. That’s the rate right then. The watch also reports a whole interval’s average.`;
    case "average": return `${fixed(r.distance)} metres divided by ${r.width} seconds gives ${fixed(r.mean)} m/s. This average remembers nothing before second ${start}.`;
    case "strip": return sample?.kind === "finite" ? `The whole strip is ${fixed(sample.strip.area)} metres. That’s the increase in distance from second ${x} to ${seconds(x + h)}.`
      : "As the new time advances, the area you add is its distance beyond the marked second.";
    case "width": return `The width h measures added time in seconds. ${h > 0 ? `Here it’s ${Number(h.toPrecision(4))} s. ` : ""}Dividing the added distance by this width gives an average speed.`;
    case "height": return sample?.kind === "finite"
      ? `A steady ${sample.slope.toFixed(3)} m/s covers the same distance in the same time. That’s both the rectangle’s height and the slope between the two distance readings.`
      : "The limiting height is the speed at the starting edge.";
    case "limit": return (id === "limit" && p === 1 || id === "derivative")
      ? `The two times have come together. No division takes place here. The limiting slope is the speed at second ${x}, about ${r.now.toFixed(3)} m/s.`
      : "The height and the slope agree at each positive width. As the interval shrinks, continuity traps both between speeds that approach the speed at the edge.";
  }
}

export function explanation(e: Evidence, w: Witness) {
  if (w.kind === "mark") return { title: meanings[e.target][2], body: explainMark(e.target, w.source) };
  const r = w.reading;
  const title = `At ${seconds(r.end)} s · ${r.width}-second watch`;
  if (w.kind === "rate") return { title, body:
    `At the limit, ${fixed(r.now)} m/s enters and ${fixed(r.earlier)} m/s leaves. The shared part has canceled. The minus sign is still here.` };
  return { title, body: `Compare the next ${Number(w.comparison.h.toFixed(2))} s with the same amount of time leaving on the left. The rest cancels. Bring the width down to see the limit.` };
}
