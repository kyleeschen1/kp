import { kpPrivateFileDenyList } from "../../scripts/kp-vite-config-helpers.ts";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL(".", import.meta.url));
export default defineConfig({
  root, base: "./", publicDir: false,
  server: { host: "127.0.0.1", port: 8013, strictPort: true, fs: { deny: kpPrivateFileDenyList(), allow: [fileURLToPath(new URL("../..", import.meta.url))] } },
  build: { outDir: "dist", emptyOutDir: true }
});
