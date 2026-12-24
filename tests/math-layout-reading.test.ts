import { strict as assert } from "node:assert";
import test from "node:test";
import { createDistributionExpansionAnimationAsset, createDistributionFactoringAnimationAsset }
  from "../src/animation/distribution-adapter.ts";
import { sampleKpLessonCanonicalDistributionMotion } from "../src/animation/distribution-motion-profile.ts";
import { wholeFrame, wholePlan } from "../src/experiments/math-layout/night/whole-motion.ts";
import { createNumeratorSplitEquationAnimationAsset } from "../src/animation/numerator-split-merge-equation-adapter.ts";
import { distributionMs, splitMs } from "../src/experiments/math-layout/lesson-time.ts";

test("the lab quotient follows the established distribution clock and reveal on replay and reverse",()=>{
  for(const asset of [createDistributionExpansionAnimationAsset(),createDistributionFactoringAnimationAsset()])
    assert.equal(distributionMs,asset.timeline?.durationMs);
  assert.equal(splitMs,createNumeratorSplitEquationAnimationAsset().timeline?.durationMs);
  const plan=wholePlan();
  for(const p of [0,.42,.51,.65,.72,.94,1,.72,.42,0]){
    const reference=sampleKpLessonCanonicalDistributionMotion(p);
    const frame=wholeFrame(plan,p);
    plan.tracks.forEach((t,i)=>{
      if(t.bundle==="second")assert.equal(frame[i]!.opacity,reference.followerOpacity);
      if(t.bundle==="first")assert.equal(frame[i]!.x,t.dx*reference.leaderProgress);
    });
  }
});
