import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["composition-area.browser.spec.ts"],
  timeout: 45_000,
  outputDir: "../../tmp/codex/composition-area-review"
});
