import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["projection-notebook.browser.spec.ts", "inner-product-projection.browser.spec.ts"],
  timeout: 60_000,
  outputDir: "../../tmp/codex/projection-notebook-review"
});
