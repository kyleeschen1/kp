import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["circle-trig.browser.spec.ts"],
  timeout: 45_000,
  outputDir: "../../tmp/codex/circle-trig-review"
});
