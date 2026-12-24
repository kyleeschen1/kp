import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { slotPlan } from "./src/experiments/math-layout/slot-motion.ts";
import { kpViteDevelopmentServer, kpViteProductionBuild, kpViteProjectRoot,
  kpViteScopedRootRedirectPlugin } from "./scripts/kp-vite-config-helpers.ts";

const root = kpViteProjectRoot(import.meta.url);
const pathname = "/experiments/math-layout/";
// The combined component is a classic script, not an HMR module. Leave
// the ?url import to Vite and deliver the script itself byte for byte.
function localMathJax():Plugin {
  const path="/node_modules/mathjax/tex-svg.js";
  return {name:"kp-local-mathjax",configureServer(server){
    const script=readFileSync(resolve(root,"."+path));
    server.middlewares.use((request,response,next)=>{
      if(request.method!=="GET" || request.url!==path)return next();
      response.setHeader("Content-Type","text/javascript");
      response.setHeader("Content-Length",script.byteLength);
      response.end(script);
    });
  }};
}
// Compile the accepted fixture once in the build (or local dev server).
// The separate data import lets the probe count its actual on-wire cost.
function preparedExample():Plugin {
  const id="virtual:kp-prepared-slot";
  return {name:"kp-prepared-slot",
    resolveId(source){return source===id?"\0"+id:null;},
    load(source){return source==="\0"+id?"export default "+JSON.stringify(slotPlan(true))+";":null;},
    generateBundle(_options,bundle){
      const chunks:Record<string,string[]>={};
      for(const item of Object.values(bundle))if(item.type==="chunk")
        chunks[item.fileName]=item.moduleIds.map(m=>m.replace(resolve(root)+"/","").replace(/^\0/,""));
      // Local evidence only. No reader request is made for this manifest.
      this.emitFile({type:"asset",fileName:".vite/math-layout-modules.json",source:JSON.stringify(chunks,null,2)});
    }
  };
}
export default defineConfig({
  plugins: [kpViteScopedRootRedirectPlugin({ name: "math-layout", pathname }),preparedExample(),localMathJax()],
  server: kpViteDevelopmentServer({ port: 8217 }),
  build: kpViteProductionBuild({
    outDir: "dist/math-layout",
    entries: {
      comparison: resolve(root, "." + pathname + "index.html"),
      studies: resolve(root, "." + pathname + "night.html"),
      prepared: resolve(root, "." + pathname + "prepared.html")
    }
  })
});
