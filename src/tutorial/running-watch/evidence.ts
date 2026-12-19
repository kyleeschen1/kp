import { compareWindows, readingAt, RunningWatchGap } from "../ftc-running-watch.ts";
import { isWatchTarget, type WatchTarget } from "./attention.ts";
import { cueById, passages, score, watchFrame, type Cue, type CueId, type WatchFrame } from "./score.ts";

export type Moment = { readonly cue: CueId; readonly p: number };
export interface Evidence {
  readonly origin: Moment;
  readonly target: WatchTarget;
  readonly visit: { readonly kind: "mark" } | {
    readonly kind: "comparison";
    readonly example: "then" | "here";
    /** Hundredths of one second. Zero selects the limit, never a zero-width average. */
    readonly hundredths: number;
  };
}

export function availableTargets(frame: WatchFrame): readonly WatchTarget[] {
  if (frame.illustration) return [];
  switch (frame.id) {
    case "opening": case "puzzle": return ["speed", "average"];
    case "rectangle": return ["window"];
    case "minute": return ["window", "speed", "average"];
    case "in": return ["incoming", "window"];
    case "out": return ["outgoing", "incoming", "common"];
    case "shared": case "collect": case "subtract": case "cancel": case "ten": case "five":
      return ["common", "outgoing", "incoming", "remove"];
    case "total": return ["upper", "window"];
    case "increment": case "zoom": return ["strip", "width", "upper"];
    case "level": case "divide": case "quotient": return ["width", "height", "strip", "upper"];
    case "secant": case "narrow": case "limit":
      return frame.id === "limit" && frame.p === 1 ? ["limit", "upper"] : ["limit", "height", "width", "strip", "upper"];
    case "derivative": return ["limit", "upper"];
    case "return": return ["earlier", "upper", "lower", "window"];
    case "endpoints": case "minus": case "predict": case "turn": case "rise":
    case "explain": case "setting": return ["remove", "earlier", "upper", "lower", "window", "average"];
    case "teacher": return [];
  }
}

const stale = () => new RunningWatchGap("stale-reference",
  "This link names a different version or a moment that doesn’t exist in this lesson.");

export function occurrence(id: CueId) {
  const passage = passages.find(item => item.cues.some(c => c.id === id));
  if (!passage) throw stale();
  const i = passage.cues.findIndex(c => c.id === id);
  const before = passage.cues[i - 1]?.id ?? `${passage.id}.begin`;
  const cue: Cue = passage.cues[i]!;
  return { part: passage.id, from: cue.action ? before : id, to: id };
}

export function atCue(key: string, p: number): Moment {
  if (!Number.isFinite(p) || p < 0 || p > 1) throw stale();
  const cue = cueById(key);
  return { cue: cue.id, p: "action" in cue ? p : 1 };
}

const examples = new Set<WatchTarget>(["remove", "outgoing", "earlier", "lower"]);
export const canCompare = (id: WatchTarget) => examples.has(id);

export function checkEvidence(e: Evidence): WatchFrame {
  const { origin, target, visit } = e;
  const source = watchFrame(origin.cue, origin.p);
  if (source.p !== origin.p || !availableTargets(source).includes(target)) throw stale();
  if (visit.kind === "comparison" && (!canCompare(target) ||
      !Number.isInteger(visit.hundredths) || visit.hundredths < 0 || visit.hundredths > 100 ||
      (visit.example !== "then" && visit.example !== "here"))) throw stale();
  return source;
}

export function witness(e: Evidence) {
  const source = checkEvidence(e);
  const { visit } = e;
  if (visit.kind === "mark") return { kind: "mark" as const, source };
  const r = visit.example === "then" ? readingAt(score.time, score.width) : source.reading;
  if (!visit.hundredths) return { kind: "rate" as const, source, reading: r };
  const comparison = compareWindows(r.end, r.width, visit.hundredths / 100);
  return { kind: "finite" as const, source, reading: r, comparison };
}

export type Witness = ReturnType<typeof witness>;

/** Only public, replayable facts are serialized. Never copy the host's search
 * string, any learner writing, pixel geometry, or a possibly stale computed t. */
export function evidenceQuery(e: Evidence) {
  checkEvidence(e);
  const { cue, p } = e.origin;
  const address = occurrence(cue);
  const params = new URLSearchParams({
    view: "ftc-tutorial", lesson: score.id, rev: String(score.revision), run: score.source,
    ...address, cue, p: String(p), point: e.target
  });
  if (e.visit.kind === "comparison") {
    params.set("example", e.visit.example);
    params.set("span", String(e.visit.hundredths));
  }
  return params;
}

const pinned = ["rev", "run", "part", "from", "to", "point", "example", "span"];
export function readEvidence(query: URLSearchParams): Evidence | undefined {
  if (!pinned.some(k => query.has(k))) return undefined;
  try {
    const target = query.get("point");
    const example = query.get("example");
    if (!target || !isWatchTarget(target) || (example !== null && example !== "then" && example !== "here")) throw stale();
    const value: Evidence = {
      origin: atCue(query.get("cue") ?? "", Number(query.get("p"))), target,
      visit: example ? { kind: "comparison", example, hundredths: Number(query.get("span")) } : { kind: "mark" }
    };
    // Rebuilding from the score simultaneously checks identity, permitted
    // parameters, unique fields, and both endpoints of this occurrence.
    const exact = evidenceQuery(value);
    if ([...query].length !== [...exact].length || [...exact].some(([k, v]) => query.get(k) !== v)) throw stale();
    return value;
  } catch { throw stale(); }
}
