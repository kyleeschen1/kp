import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { slotPlan } from "./src/experiments/math-layout/slot-motion.ts";
import { compileBook } from "./src/experiments/math-layout/course/compile-book.ts";
import { prepareFormula } from "./src/experiments/math-layout/prepared-formula.ts";
import { compositionPage } from "./src/experiments/math-layout/passage/page.ts";
import { manuscripts, settings } from "./src/experiments/math-layout/passage/tuning.ts";
import { rotationPage } from "./src/experiments/math-layout/rotation/page.ts";
import { captionPage } from "./src/experiments/math-layout/captions/page.ts";
import { treatmentCss } from "./src/experiments/math-layout/cartesian/optics.ts";
import { focusPage } from "./src/experiments/math-layout/focus/page.ts";
import { linesPage } from "./src/experiments/math-layout/lines/page.ts";
import { materialsPage } from "./src/experiments/math-layout/materials/page.ts";
import { parabolaPage } from "./src/experiments/math-layout/parabola/page.ts";
import { basisPage } from "./src/experiments/math-layout/basis/page.ts";
import { stageColors } from "./src/experiments/math-layout/basis/palette.ts";
import { trigPage } from "./src/experiments/math-layout/trig/page.ts";
import { circlePage } from "./src/experiments/math-layout/circle/page.ts";
import { cartesianPage } from "./src/experiments/math-layout/cartesian/page.ts";
import { signedExample } from "./src/experiments/math-layout/passage/source.ts";
import { compileExchanges } from "./src/experiments/math-layout/studies/build-exchanges.ts";
import { kpViteDevelopmentServer, kpViteProductionBuild, kpViteProjectRoot,
  kpViteScopedRootRedirectPlugin } from "./scripts/kp-vite-config-helpers.ts";

const root = kpViteProjectRoot(import.meta.url);
const pathname = "/experiments/math-layout/";
// Paint the selected paper before the module graph or fonts are available.
// Only build-owned values enter the CSS. An unknown URL choice gets Midnight.
const reading=settings(null,true,"rails");
const initialType=(["size","width","leading","tracking","words","formula"] as const)
  .map(key=>`--t-${key}:${reading[key]}`).join(";");
const manuscriptStyles=`:root[data-manuscript]{${initialType};background-color:var(--paper);color:var(--ink)}`+Object.entries(manuscripts).map(([name,m])=>{
  const selector=name==="Midnight"?"[data-manuscript]":`[data-manuscript="${name}"]`;
  return `:root${selector}{color-scheme:${name==="Paper"?"light":"dark"};
    --paper:${m.paper};--ink:${m.ink};--muted:${m.quiet};--rule:${m.idle};--accent:${m.accent}}`;
}).join("\n");
// Read on HTML transform so the shared dev server picks up typography edits on reload.
const articleStyles=()=>manuscriptStyles+readFileSync(
  resolve(root,"src/experiments/math-layout/passage/manuscript-measure.css"),"utf8");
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
  const examples=new Map<string,()=>unknown>([
    ["virtual:kp-exchanges",()=>compileExchanges()],
    ["virtual:kp-spring-lesson",()=>compileBook()],
    ["virtual:kp-prepared-slot",()=>slotPlan(true)],
    ["virtual:kp-mono-original",()=>prepareFormula("original")],
    ["virtual:kp-mono-repeated",()=>prepareFormula("repeated")]
  ]);
  return {name:"kp-prepared-slot",
    resolveId(source){return examples.has(source)?"\0"+source:null;},
    load(source){
      const make=source.startsWith("\0")?examples.get(source.slice(1)):undefined;
      return make?"export default "+JSON.stringify(make())+";":null;
    },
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
  plugins: [kpViteScopedRootRedirectPlugin({ name: "math-layout", pathname }),preparedExample(),localMathJax(),{
    name:"kp-composition-article",
    transformIndexHtml: { order:"pre",async handler(html,context){
      // Development must invalidate the SVG markup with its client bindings.
      // The copy bundled with this config can outlive an edit to the figure.
      if(html.includes("<!-- kp:lines -->")){
        const render:typeof linesPage=context.server
          ?(await context.server.ssrLoadModule("/src/experiments/math-layout/lines/page.ts"))["linesPage"]
          :linesPage;
        const {colors,article}=render();
        return html.replace("/* kp:pigments */",()=>colors+";")
          .replace("<!-- kp:lines -->",()=>article);
      }
      if(html.includes("<!-- kp:materials -->")){
        const render:typeof materialsPage=context.server
          ?(await context.server.ssrLoadModule("/src/experiments/math-layout/materials/page.ts"))["materialsPage"]
          :materialsPage;
        const {colors,article}=render();
        return html.replace("/* kp:pigments */",()=>colors+";")
          .replace("<!-- kp:materials -->",()=>article);
      }
      if(html.includes("<!-- kp:focus -->")){
        const render:typeof focusPage=context.server
          ?(await context.server.ssrLoadModule("/src/experiments/math-layout/focus/page.ts"))["focusPage"]
          :focusPage;
        const {colors,article}=render();
        return html.replace("/* kp:pigments */",()=>colors+";")
          .replace("<!-- kp:focus -->",()=>article);
      }
      if(html.includes("<!-- kp:parabola -->")){
        const render:typeof parabolaPage=context.server
          ?(await context.server.ssrLoadModule("/src/experiments/math-layout/parabola/page.ts"))["parabolaPage"]
          :parabolaPage;
        const {colors,drawing}=render();
        return html.replace("/* kp:pigments */",()=>colors+";")
          .replace("<!-- kp:parabola -->",()=>drawing);
      }
      if(html.includes("<!-- kp:basis -->")){
        const render:typeof basisPage=context.server
          ?(await context.server.ssrLoadModule("/src/experiments/math-layout/basis/page.ts"))["basisPage"]
          :basisPage;
        return html.replace("/* kp:manuscripts */",()=>articleStyles()+`:root[data-basis]{${stageColors}}`)
          .replace("<!-- kp:basis -->",render);
      }
      if(html.includes("<!-- kp:trig -->")){
        const render:typeof trigPage=context.server
          ?(await context.server.ssrLoadModule("/src/experiments/math-layout/trig/page.ts"))["trigPage"]
          :trigPage;
        return html.replace("/* kp:manuscripts */",articleStyles)
          .replace("<!-- kp:trig -->",render);
      }
      if(html.includes("<!-- kp:circle -->"))return html.replace("<!-- kp:circle -->",circlePage);
      if(html.includes("<!-- kp:cartesian -->"))return html
        .replace("/* kp:manuscripts */",treatmentCss)
        .replace("<!-- kp:cartesian -->",cartesianPage);
      if(html.includes("<!-- kp:captions -->"))return html
        .replace("/* kp:manuscripts */",articleStyles)
        .replace("<!-- kp:captions -->",captionPage);
      if(html.includes("<!-- kp:rotation -->"))return html
        .replace("/* kp:manuscripts */",()=>manuscriptStyles)
        .replace("<!-- kp:rotation -->",rotationPage);
      // Two checked source examples share the very same unenhanced page.
      // The second remains readable with scripts turned off.
      const signed=html.includes("<!-- kp:signed-composition -->");
      const entry=signed?readFileSync(resolve(root,"."+pathname+"passage.html"),"utf8"):html;
      return entry.includes("<!-- kp:composition -->") ?
        entry.replace("/* kp:manuscripts */",articleStyles)
          .replace("<!-- kp:composition -->",()=>compositionPage(signed?signedExample:undefined)) : html;
    }}
  }],
  server: kpViteDevelopmentServer({ port: 8217 }),
  build: kpViteProductionBuild({
    outDir: "dist/math-layout",
    entries: {
      comparison: resolve(root, "." + pathname + "index.html"),
      studies: resolve(root, "." + pathname + "night.html"),
      course: resolve(root, "." + pathname + "course.html"),
      passage: resolve(root, "." + pathname + "passage.html"),
      rotation: resolve(root, "." + pathname + "rotation.html"),
      captions: resolve(root, "." + pathname + "captions.html"),
      focus: resolve(root, "." + pathname + "focus.html"),
      lines: resolve(root, "." + pathname + "lines.html"),
      materials: resolve(root, "." + pathname + "materials.html"),
      parabola: resolve(root, "." + pathname + "parabola.html"),
      basis: resolve(root, "." + pathname + "basis.html"),
      trig: resolve(root, "." + pathname + "trig.html"),
      circle: resolve(root, "." + pathname + "circle.html"),
      cartesian: resolve(root, "." + pathname + "cartesian.html"),
      signed: resolve(root, "." + pathname + "signed.html"),
      compiled: resolve(root, "." + pathname + "compiled.html"),
      prepared: resolve(root, "." + pathname + "prepared.html")
    }
  })
});
