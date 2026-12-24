import { slotPlan } from "./slot-motion.ts";
import { playSlot } from "./slot-player.ts";
export { draw } from "./slot-player.ts";

export function mountSlot(panel: HTMLDetailsElement, display: boolean, initial: number,
  onSample?: Parameters<typeof playSlot>[3], step?: Parameters<typeof slotPlan>[1]) {
  return playSlot(panel, slotPlan(display, step), initial, onSample);
}
