import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["polynomial-accumulation.browser.spec.ts"],
  timeout: 45_000,
  outputDir: "../../tmp/codex/polynomial-accumulation-review"
});
