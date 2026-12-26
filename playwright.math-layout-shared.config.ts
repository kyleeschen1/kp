import {defineConfig} from "@playwright/test";
import base from "./playwright.math-layout.config.ts";

// Exercise the same running Vite process as the review link. Starting a
// fresh server here would discard stale transform and resolution errors.
export default defineConfig({
  testDir:"./tests",
  testMatch:["math-layout-cartesian-lines.browser.spec.ts","math-layout-materials.browser.spec.ts","math-layout-focus.browser.spec.ts","math-layout-parabola.browser.spec.ts","math-layout-basis.browser.spec.ts","math-layout-trig.browser.spec.ts","math-layout-circle.browser.spec.ts","math-layout-cartesian.browser.spec.ts","math-layout-passage.browser.spec.ts","math-layout-reader-performance.browser.spec.ts","math-layout-compact.browser.spec.ts","math-layout-rotation.browser.spec.ts","math-layout-captions.browser.spec.ts"],
  grep:/layout studio/,
  outputDir:"tmp/codex/math-layout-shared",
  use:{...base.use,baseURL:"http://127.0.0.1:8217"}
});
