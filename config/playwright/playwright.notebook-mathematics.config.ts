import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["notebook-mathematics.browser.spec.ts", "notebook-mathematics-matrix.browser.spec.ts", "matrix-reuse.browser.spec.ts"],
  timeout: 60_000,
  outputDir: "../../tmp/codex/notebook-mathematics-review"
});
