import { defineConfig, type PlaywrightTestConfig } from "@playwright/test";
import base from "../../playwright.config.ts";

// These reviews attach to an existing preview. No demo owns another suite's
// browser settings, spec selection or output folder.
export function localReview(options: {
  testMatch: string[];
  outputDir: string;
  timeout?: number;
  use?: PlaywrightTestConfig["use"];
}) {
  const { webServer: _managedServer, ...local } = base;
  return defineConfig({
    ...local,
    testDir: "../../tests",
    ...options,
    use: { ...base.use, baseURL: "http://127.0.0.1:8000", ...options.use }
  });
}
