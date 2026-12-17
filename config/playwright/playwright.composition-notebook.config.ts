import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["composition-notebook.browser.spec.ts", "composition-area.browser.spec.ts"],
  timeout: 60_000,
  outputDir: "../../tmp/codex/composition-notebook-review"
});
