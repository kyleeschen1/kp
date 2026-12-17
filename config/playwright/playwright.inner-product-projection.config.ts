import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["inner-product-projection.browser.spec.ts"],
  timeout: 45_000,
  outputDir: "../../tmp/codex/inner-product-projection-review"
});
