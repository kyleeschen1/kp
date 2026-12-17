import { kpPrivateFileDenyList } from "../../scripts/kp-vite-config-helpers.ts";
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  root: fileURLToPath(new URL('./', import.meta.url)),
  base: './', publicDir: false,
  server: { host: '127.0.0.1', port: 8012, strictPort: true, fs: { deny: kpPrivateFileDenyList(), allow: [fileURLToPath(new URL('../../', import.meta.url))] } },
  build: { outDir: 'dist', emptyOutDir: true }
});
