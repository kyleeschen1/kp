import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4217";
export default defineConfig({
  testDir: "./tests",
  testMatch: "math-layout*.browser.spec.ts",
  outputDir: "tmp/codex/math-layout",
  use: { baseURL, browserName: "chromium", trace: "retain-on-failure" },
  webServer: [{
    command: "npm run dev:math-layout -- --port 4217",
    url: baseURL + "/experiments/math-layout/",
    reuseExistingServer: false
  }, {
    command: "npm run preview:math-layout",
    url: "http://127.0.0.1:4218/experiments/math-layout/",
    reuseExistingServer: false
  }]
});
