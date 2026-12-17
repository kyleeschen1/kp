import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["matrix-authoring.browser.spec.ts", "matrix-authoring-production.browser.spec.ts"],
  timeout: 60_000,
  outputDir: "../../tmp/codex/matrix-authoring-review"
});
