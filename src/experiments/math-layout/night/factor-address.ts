import { fractionStep, verifyNumerator } from "../distribution.ts";
import { LayoutGap } from "../layout.ts";
import { sampleSlot, type slotPlan } from "../slot-motion.ts";

export const revision = "case-01.common-factor.1";
export const { intent } = verifyNumerator();
const source = fractionStep.source.factors[0];
const terms = fractionStep.target.terms;
type Plan = ReturnType<typeof slotPlan>;
type Address = {
  revision:string; view:string; object:string; step:string;
  progress:number; instance:string; occurrence:string; offset:number;
};

export function factorTopics(plan: Plan) {
  const tracks = (["factor","copy"] as const).map((role,i) => {
    const matches = plan.tracks.filter(t => t.role === role);
    const track = matches[0], term = terms[i]!;
    if (matches.length !== 1 || !track || !track.end || track.m.occurrence !== source.id ||
      track.end.occurrence !== intent.targetEntityIds[i] || track.end.occurrence !== term.factors[0].id)
      throw new LayoutGap(role,"Expected one uniquely bound branch of the common factor.");
    return { role, index:plan.tracks.indexOf(track), instance:track.m.id, occurrence:track.end.occurrence,
      product:term, name:term.factors.map(f => f.name).join(""), other:term.factors[1].name };
  });
  function available(poses: ReturnType<typeof sampleSlot>) {
    const apart = poses[tracks[1]!.index]!.opacity > 0;
    return tracks.map(track => ({
      ...track, visible:poses[track.index]!.opacity>0, apart,
      occurrence:apart ? track.occurrence : source.id,
      button:apart || track.role === "copy" ? "a in " + track.name : "Common a"
    }));
  }
  const initial = {revision, view:"ask-here", object:"scalar."+source.name,step:intent.id};
  function locate(address: Address) {
    if (address.revision !== initial.revision || address.step !== initial.step || address.view !== initial.view ||
      address.object !== initial.object || !Number.isFinite(address.offset) ||
      !Number.isInteger(address.progress) || address.progress < 0 || address.progress > 1000)
      throw new LayoutGap("return","This location belongs to a different reading or revision.");
    const choices = available(sampleSlot(plan,address.progress/1000));
    const selected = choices.filter(c => c.visible && c.instance === address.instance && c.occurrence === address.occurrence);
    if (selected.length !== 1) throw new LayoutGap(address.occurrence,"The selected letter is absent or ambiguous here.");
    return selected[0]!;
  }
  function save(choice: ReturnType<typeof available>[number], p: number, offset:number): Address {
    const address = {...initial, instance:choice.instance, occurrence:choice.occurrence, progress:Math.round(1000*p),offset};
    locate(address);
    return address;
  }
  return {available, save, locate, source};
}
