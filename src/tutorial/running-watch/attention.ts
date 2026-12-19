import { compileKpCrossViewAttentionPlan } from "../cross-view-attention.ts";
import {
  validateKpCrossViewCorrespondenceMap, type KpCrossViewCorrespondenceMap
} from "../cross-view-correspondence.ts";
import { RunningWatchGap } from "../ftc-running-watch.ts";

/** A location is meaningful before we decide how to emphasize it. Several
 * different claims may refer to the same mark, most importantly the old edge. */
export const meanings = {
  speed: ["now", "right-value", "Your speed now"],
  average: ["mean", "mean-value", "The speed on the watch"],
  window: ["minute", "distance", "The distance that still counts"],
  incoming: ["entering", "in", "Distance that's coming in"],
  outgoing: ["leaving", "out", "Distance that's dropping out"],
  common: ["overlap", "common", "The distance counted twice"],
  remove: ["left-edge", "subtract", "Why take away the earlier speed?"],
  earlier: ["left-time", "offset", "How far back to look"],
  upper: ["right-edge", "end", "The end of the interval"],
  lower: ["left-edge", "start", "The start of the interval"],
  width: ["width", "h", "The time you ran"],
  height: ["height", "bar", "Why divide by the time?"],
  limit: ["slope", "limit", "The change from average to instant"],
  strip: ["strip", "gain", "Distance gained since the marked time"]
} as const;

export type WatchTarget = keyof typeof meanings;
export const targetIds = Object.keys(meanings).filter(isWatchTarget);

export function isWatchTarget(id: string): id is WatchTarget {
  return Object.hasOwn(meanings, id);
}
const map: KpCrossViewCorrespondenceMap = {
  id: "watch.correspondence",
  members: targetIds.flatMap(id => (["graph", "notation"] as const).map((viewId, i) => ({
    id: `${id}.${viewId}`, role: id, viewId, selectorId: meanings[id][i]!
  }))),
  identities: targetIds.map(id => ({
    id, meaning: meanings[id][2], memberIds: [`${id}.graph`, `${id}.notation`]
  })),
  correspondences: targetIds.map(id => ({
    id, kind: "evidence-to-claim", sourceMemberId: `${id}.graph`, targetMemberId: `${id}.notation`,
    reversible: true, summary: meanings[id][2]
  }))
};
const problems = validateKpCrossViewCorrespondenceMap(map);
if (problems.length) throw new RunningWatchGap("invalid-score", problems[0]!.message);

export const attention = compileKpCrossViewAttentionPlan({
  id: "watch.evidence", map, correspondenceIds: targetIds
});

export function focusRefs(id: WatchTarget) {
  const link = attention.transmissions.find(t => t.correspondenceId === id)!;
  const intent = attention.salience.intents.find(i => i.id === link.salienceIntentId)!;
  if (intent.kind !== "transmit") throw new RunningWatchGap("invalid-score", `Missing transmission for ${id}.`);
  return [...intent.sourceEntityIds, ...intent.targetEntityIds];
}
