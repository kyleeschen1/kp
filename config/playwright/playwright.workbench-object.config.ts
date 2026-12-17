import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["fraction-notebook-object.browser.spec.ts"],
  timeout: 90_000,
  use: { baseURL: "http://127.0.0.1:1426", viewport: { width: 1600, height: 1000 } },
  outputDir: "../../tmp/codex/workbench-object-review"
});
