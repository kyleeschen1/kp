import { defineConfig } from "@playwright/test";
import base from "../../playwright.config.ts";
import { desktopProjects, projectRoot } from "./shared.ts";

const baseURL = "http://127.0.0.1:8196";
export default defineConfig({
  ...base, testMatch: ["tests/running-watch.browser.spec.ts"],
  projects: desktopProjects("chromium", "firefox"),
  use: { ...base.use, baseURL, actionTimeout: 4_000 },
  webServer: {
    cwd: projectRoot, command: "npm run dev:client -- --host 127.0.0.1 --port 8196 --strictPort",
    url: baseURL, reuseExistingServer: true, timeout: 120_000
  },
  outputDir: "../../tmp/codex/running-watch-review"
});
