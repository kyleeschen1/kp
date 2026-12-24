import {slotExpression} from "../cases.ts";
import {fractionStep} from "../distribution.ts";
import {layout,LayoutGap} from "../layout.ts";
import {slotPlan,sampleSlot} from "../slot-motion.ts";

export const plan=slotPlan(true);
export const phrase=layout(fractionStep.numerator,"text","phrase");
export const letter=layout(fractionStep.source.factors[0].name,"text");
const original=layout(slotExpression(fractionStep.numerator),"display");
const split=layout(slotExpression(fractionStep.distributed),"display");
function smooth(v:number){
  const t=Math.max(0,Math.min(1,v));
  return t*t*(3-2*t);
}

export function paragraphFrame(p:number){
  if(!Number.isFinite(p)||p<0||p>1)throw new LayoutGap("paragraph","Use the interval from zero to one.");
  // Pause at each end. A direct seek and a reverse arrival get the same
  // reservation, including while the text is still.
  const slot=p<.25?Math.max(0,(p-.05)*1.25):p>=.95?1:p>.75?.75+(p-.75)*1.25:p;
  const reveal=smooth((p-.05)/.2)-smooth((p-.5)/.2);
  const currentHeight=p<=.05?original:p>=.95?split:plan.box;
  return {
    poses:sampleSlot(plan,slot),progress:slot,
    visible:letter.width+reveal*(phrase.width-letter.width),
    fit(reserve:boolean){
      return {
        width:reserve||p>.05&&p<.7?phrase.width:letter.width,
        rise:reserve?plan.box.rise:currentHeight.rise,
        depth:plan.box.depth
      };
    }
  };
}
