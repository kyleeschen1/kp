import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["math-reference.browser.spec.ts"],
  timeout: 90_000,
  outputDir: "../../tmp/codex/math-reference-review"
});
