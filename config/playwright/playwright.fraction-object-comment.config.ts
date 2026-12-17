import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["fraction-flow.browser.spec.ts"],
  timeout: 90_000,
  outputDir: "../../tmp/codex/fraction-flow"
});
