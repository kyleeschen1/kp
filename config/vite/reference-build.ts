import { gzipSync } from "node:zlib";
import { defineConfig } from "vite";

// Count the complete output, including lazy chunks, HTML and font assets.
// Each reference retains its public command, plugin name and report wording.
export function referenceBuild(id: string, consumer: string, name: string, fontLabel = "font formats") {
  return defineConfig({
    plugins: [{
      name,
      writeBundle(_options, bundle) {
        const totals = { jsCssGzip: 0, allEmittedGzip: 0, files: 0 };
        for (const [file, entry] of Object.entries(bundle)) {
          const gzip = gzipSync(entry.type === "chunk" ? entry.code : entry.source).byteLength;
          totals.files++;
          totals.allEmittedGzip += gzip;
          if (/\.(?:js|css)$/.test(file)) totals.jsCssGzip += gzip;
        }
        console.log(JSON.stringify({
          consumer, ...totals,
          qualification: `Complete emitted assets including all ${fontLabel} and HTML; per-file gzip estimates, not network or memory.`
        }));
      }
    }],
    build: {
      outDir: `tmp/codex/${id}-build`,
      emptyOutDir: true,
      rollupOptions: { input: `experiments/${id}/index.html` }
    }
  });
}
