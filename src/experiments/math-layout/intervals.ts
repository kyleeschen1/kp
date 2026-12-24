import { LayoutGap } from "./layout-values.ts";

// Scrubbing uses equally spaced labeled stops. Playback allocates real
// milliseconds per action, so a long explanation need not slow a short one.
export function intervals(count: number, duration: number, durations?: readonly number[]) {
  if (count<2 || !Number.isInteger(count) || !Number.isFinite(duration) || duration<=0)
    throw new LayoutGap("clock","Provide a duration and two or more checkpoints.");
  const unit = (p:number) => Math.min(1,Math.max(0,p));
  if (!durations) return { elapsed:unit, progress:unit };
  const n = count-1;
  if (durations.length!==n || durations.some(v=>!(v>0 && Number.isFinite(v))) ||
      durations.reduce((a,b)=>a+b,0)!==duration)
    throw new LayoutGap("clock","Supply one positive duration per interval, summing to the total.");
  const times = [0];
  for (const d of durations) times.push(times.at(-1)!+d);
  return {
    elapsed(p:number) {
      const beat = unit(p)*n, i = Math.min(n-1,Math.floor(beat));
      return (times[i]! + (beat-i)*durations[i]!)/duration;
    },
    progress(t:number) {
      const ms = unit(t)*duration, i = Math.min(n-1,times.findIndex(end=>end>=ms)-1);
      return i<0 ? 0 : (i+(ms-times[i]!)/durations[i]!)/n;
    }
  };
}
