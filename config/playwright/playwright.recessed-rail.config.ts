import { localReview } from "./local-review.ts";

// Retain the scoped command as the regression entrypoint for the reset.
export default localReview({
  testMatch: ["fraction-ridge.browser.spec.ts"],
  timeout: 90_000,
  outputDir: "../../tmp/codex/fraction-ridge"
});
