import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["matrix-interpretations.browser.spec.ts", "matrix-player-lifecycle.browser.spec.ts"],
  outputDir: "../../tmp/codex/matrix-interpretations-review"
});
