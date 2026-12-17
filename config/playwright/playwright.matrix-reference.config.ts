import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["matrix-reference.browser.spec.ts", "matrix-column-linked-embed.browser.spec.ts"],
  timeout: 60_000,
  outputDir: "../../tmp/codex/matrix-reference-review"
});
