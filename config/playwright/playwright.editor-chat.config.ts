import { localReview } from "./local-review.ts";

export default localReview({
  testMatch: ["fraction-notebook-chat.browser.spec.ts"],
  timeout: 60_000,
  outputDir: "../../tmp/codex/editor-chat-review"
});
