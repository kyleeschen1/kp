import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["notebook.browser.spec.ts"],
  timeout: 60_000,
  outputDir: "../../tmp/codex/notebook-review"
});
