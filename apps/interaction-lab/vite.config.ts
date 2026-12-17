import { kpPrivateFileDenyList } from "../../scripts/kp-vite-config-helpers.ts";
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = fileURLToPath(new URL('.', import.meta.url));
export default defineConfig({
  root, base: './', publicDir: false,
  server: { host: '127.0.0.1', port: 8011, strictPort: true, fs: { deny: kpPrivateFileDenyList(), allow: [fileURLToPath(new URL('../../', import.meta.url))] } },
  build: { outDir: 'dist', emptyOutDir: true }
});
