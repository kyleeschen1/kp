import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { build, isFileServingAllowed, resolveConfig } from "vite";
import postcss from "postcss";
import { kpDevelopmentBuildEntries, kpProductionCompatibilityBuildEntries } from "../src/dev-toolbar/development-page-build-entries.ts";
import { extractKpTypescriptImportReferences } from "../scripts/typescript-import-extractor.ts";
import { notebookThemeBootstrap } from "../scripts/notebook-theme-bootstrap.ts";

const root = resolve(import.meta.dirname, "..");

test("independent dev servers cannot rewrite each other's optimized module graph", async () => {
  const config = (port: number) => resolveConfig({ root, configFile: resolve(root, 'vite.config.ts'), server: { port } }, 'serve');
  const shared = await config(8000), browserCheck = await config(8012), restart = await config(8000);
  // Authoring and local chat middleware share this listener.
  for (const { server } of [shared, browserCheck]) {
    assert.equal(server.host, "127.0.0.1");
    assert.equal(server.strictPort, true);
    assert.equal(server.fs.strict, true);
    assert.notEqual(server.allowedHosts, true);
  }
  // The host and deferred editors share ProseMirror. Optimizing only the
  // late imports can still invalidate the first page during initial load.
  const editorModules = ["src/fraction-notebook", "src/editor-chat"].flatMap(dir =>
    readdirSync(resolve(root, dir)).filter(f => f.endsWith(".ts")).map(f => dir + "/" + f));
  for (const file of editorModules) {
    for (const ref of extractKpTypescriptImportReferences(file, readFileSync(resolve(root, file), "utf8"))) {
      if (ref.kind !== "runtime" || !/^(?:@codemirror\/|@lezer\/|@replit\/|markdown-it$|prosemirror-[\w-]+$)/.test(ref.specifier)) continue;
      for (const config of [shared, browserCheck]) assert.ok(config.optimizeDeps.include?.includes(ref.specifier), ref.specifier);
    }
  }
  assert.notEqual(shared.cacheDir, browserCheck.cacheDir);
  assert.equal(shared.cacheDir, restart.cacheDir);
  assert.ok(shared.cacheDir.startsWith(root + '/'));
  assert.ok(browserCheck.cacheDir.startsWith(root + '/'));
});

test("the preview and labs keep private storage out of Vite's resolved file matcher", async () => {
  const defaults = await resolveConfig({ configFile: false, envDir: false }, "serve");
  const configs = ["vite.config.ts", ...["interaction", "mathematics", "player"].map(lab => `apps/${lab}-lab/vite.config.ts`)];
  for (const file of configs) {
    const config = await resolveConfig({ root, envDir: false, configFile: resolve(root, file) }, "serve");
    for (const pattern of defaults.server.fs.deny) {
      assert.ok(config.server.fs.deny.includes(pattern), `Missing Vite protection ${pattern} in ${file}`);
    }
    const allowed = (name: string) => isFileServingAllowed(config, resolve(root, name).replaceAll("\\", "/"));
    assert.equal(allowed("src/rendering/katex-adapter.ts"), true, file);
    for (const name of [
      ".env.local", ".git/config", ".kp/chat/state.json", ".kp/authoring/note.md",
      ".KP/services/owner.json", ".kp/review-logs/index.json", "logs/dev-service/web.log",
      "tmp/codex/capture.png", ".tmp/codex/draft.ts", ".worktrees/other/src/main.ts",
      "docs/project/reviews/example.local/index.html"
    ]) assert.equal(allowed(name), false, `${file} served ${name}`);
  }
});

test("specialized Playwright configurations have one owner below config", () => {
  const rootConfigs = readdirSync(root).filter(name => /^playwright.*\.config\.ts$/.test(name));
  assert.deepEqual(rootConfigs, ["playwright.config.ts"]);
  const baseline: Record<string, unknown> = JSON.parse(readFileSync(
    resolve(root, "tests/fixtures/playwright-config-baseline.json"), "utf8"));
  const actual = ["playwright.config.ts", ...readdirSync(resolve(root, "config/playwright"))
    .filter(name => /^playwright.*\.config\.ts$/.test(name))].sort();
  assert.deepEqual(actual, Object.keys(baseline).sort(), "Preserve every named suite during relocation");
});

test("npm config references resolve after tooling relocation", () => {
  const pkg: { scripts: Record<string, string> } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  for (const [name, command] of Object.entries(pkg.scripts)) {
    for (const match of command.matchAll(/(?:config\/(?:playwright|vite)\/)?(?:playwright|vite)(?:\.[\w.-]+)?\.config\.ts/g)) {
      assert.ok(existsSync(resolve(root, match[0])), `${name}: missing ${match[0]}`);
    }
  }
});

test("maintenance runs the complete selected suites once with one test worker", () => {
  const { scripts }: { scripts: Record<string, string> } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  const command = scripts["check:maintenance"] ?? "";
  assert.match(command, /--test --test-concurrency=1 /);
  const files = (name: string) => {
    const entries = scripts[name]?.split(" ").filter(path => path.endsWith(".test.ts")) ?? [];
    assert.ok(entries.length, name);
    return entries;
  };
  const suites = [
    "library-boundaries", "fraction-notebook", "notebook-mathematics", "matrix-reference", "studio-foundations",
    "matrix-reuse", "math-library", "polynomial-accumulation", "circle-trig", "composition-notebook",
    "projection-notebook", "editor-chat", "vim-coverage", "notebook",
    "tooling-configs", "git-hygiene", "direct-webgl-graph"
  ];
  const required = new Set(suites.flatMap(name => files("test:" + name)));
  assert.deepEqual(files("check:maintenance").sort(), [...required].sort());
});

test("specialized Vite configs have one owner and retain every build entry", () => {
  assert.deepEqual(readdirSync(root).filter(name => /^vite.*\.config\.ts$/.test(name)), ["vite.config.ts"]);
  const pkg: { scripts: Record<string, string> } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  for (const command of Object.values(pkg.scripts)) {
    for (const [, config] of command.matchAll(/\bvite build --config (\S+)/g)) {
      assert.match(config!, /^config\/vite\/vite\.[\w.-]+\.config\.ts$/, "Build must participate in Vite discovery");
    }
  }
  const baseline: Record<string, unknown> = JSON.parse(readFileSync(resolve(root, "tests/fixtures/vite-config-baseline.json"), "utf8"));
  const configs = ["vite.config.ts", ...readdirSync(resolve(root, "config/vite"))
    .filter(name => /^vite.*\.config\.ts$/.test(name))].sort();
  assert.deepEqual(configs, Object.keys(baseline).sort());
});

test("TypeScript root retains only solution and shared policy; all command projects exist", () => {
  assert.deepEqual(readdirSync(root).filter(name => /^tsconfig.*\.json$/.test(name)).sort(),
    ["tsconfig.base.json", "tsconfig.json"]);
  const pkg: { scripts: Record<string, string> } = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
  for (const [name, command] of Object.entries(pkg.scripts)) {
    for (const match of command.matchAll(/(?:[\w.-]+\/)*tsconfig(?:\.[\w.-]+)?\.json/g)) {
      assert.ok(existsSync(resolve(root, match[0])), `${name}: missing ${match[0]}`);
    }
  }
});

test("the notebook can rebuild its startup theme with the locked Vite toolchain", async () => {
  const theme = notebookThemeBootstrap();
  const html = "<html><head></head><body></body></html>";
  const initial = await theme.inject(html);
  assert.match(initial, /<style data-notebook-startup>/);
  assert.match(initial, /<script data-notebook-startup>.+<\/script><\/head>/s);
  theme.invalidate();
  assert.equal(await theme.inject(html), initial);
});

test("root HTML documents are registered and review hosts stay out of production", () => {
  const actual = readdirSync(root).filter(name => name.endsWith(".html")).sort();
  const atRoot = (path: string) => !path.includes("/");
  const inputs = (entries: typeof kpDevelopmentBuildEntries) =>
    entries.map(entry => entry.htmlPath).filter(atRoot).sort();
  assert.deepEqual(actual, inputs(kpDevelopmentBuildEntries));
  assert.deepEqual(inputs(kpProductionCompatibilityBuildEntries), ["index.html"]);
});

test("generated brainstorming sessions and disposable agent tools stay local", () => {
  const ignored = readFileSync(resolve(root, ".gitignore"), "utf8").split("\n");
  for (const path of ["/tmp/codex/", "/.tmp/codex/", "/.superpowers/brainstorm/"])
    assert.ok(ignored.includes(path), path);
});

test("math reference hosts receive one shared document style and keep local dimensions", async () => {
  for (const [name, width] of Object.entries({
    "circle-trig": "900px", "polynomial-accumulation": "900px",
    "composition-area": "960px", "inner-product-projection": "960px"
  })) {
    const input = resolve(root, "src/experiments", name, "style.css");
    const result = await build({ configFile: false, logLevel: "silent",
      build: { write: false, cssMinify: false, rolldownOptions: { input } } });
    assert.ok(!Array.isArray(result) && "output" in result);
    const asset = result.output.find(part => part.fileName.endsWith(".css"));
    assert.ok(asset?.type === "asset" && typeof asset.source === "string", name);
    const sheet = postcss.parse(asset.source);
    const values = (selector: string, property: string) => {
      const found: string[] = [];
      sheet.walkRules(selector, rule => {
        rule.walkDecls(property, decl => { found.push(decl.value); });
      });
      return found;
    };
    assert.deepEqual(values("main", "max-inline-size"), [width], name);
    assert.deepEqual(values("h1", "font-size"), ["var(--kp-document-title-size)"], name);
    assert.deepEqual(values("h2", "font-size"), ["var(--kp-document-heading-size)"], name);
    assert.equal(values("body", "font").length, 1, name);
  }
});
