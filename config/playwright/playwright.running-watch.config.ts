import { defineConfig } from "@playwright/test";
import base from "../../playwright.config.ts";
import { desktopProjects, projectRoot } from "./shared.ts";

const baseURL = "http://127.0.0.1:8196";
export default defineConfig({
  ...base, testMatch: ["tests/one-point.browser.spec.ts", "tests/isolate-x.browser.spec.ts", "tests/running-watch.browser.spec.ts", "tests/tutorial-ftc-surface.browser.spec.ts"],
  // Exercise the comparison and the return from inspection in a second engine.
  // Exercise the real legacy learner test on the same host as the variant.
  projects: [
    { ...desktopProjects("chromium")[0], grep: /one-point|isolate-x|running-watch\.browser\.spec\.ts|FTC learner surface scrubs/ },
    { ...desktopProjects("firefox")[0], grep: /one-point|isolate-x|point at two different minuses|cancellation yields to inspection|cinematic watch|essay area/ }
  ],
  use: { ...base.use, baseURL, actionTimeout: 4_000 },
  webServer: {
    cwd: projectRoot, command: "npm run dev:client -- --host 127.0.0.1 --port 8196 --strictPort",
    url: baseURL, reuseExistingServer: true, timeout: 120_000
  },
  outputDir: "../../tmp/codex/running-watch-review"
});
