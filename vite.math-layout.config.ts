import { resolve } from "node:path";
import { defineConfig } from "vite";
import { kpViteDevelopmentServer, kpViteProductionBuild, kpViteProjectRoot,
  kpViteScopedRootRedirectPlugin } from "./scripts/kp-vite-config-helpers.ts";

const root = kpViteProjectRoot(import.meta.url);
const pathname = "/experiments/math-layout/";
export default defineConfig({
  plugins: [kpViteScopedRootRedirectPlugin({ name: "math-layout", pathname })],
  server: kpViteDevelopmentServer({ port: 8217 }),
  build: kpViteProductionBuild({
    outDir: "dist/math-layout",
    entries: {
      comparison: resolve(root, "." + pathname + "index.html"),
      studies: resolve(root, "." + pathname + "night.html")
    }
  })
});
