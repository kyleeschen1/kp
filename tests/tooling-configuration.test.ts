import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import { isFileServingAllowed, resolveConfig } from "vite";

const root = resolve(import.meta.dirname, "..");

test("independent dev servers cannot rewrite each other's optimized module graph", async () => {
  const config = (port: number) => resolveConfig({ root, configFile: resolve(root, 'vite.config.ts'), server: { port } }, 'serve');
  const shared = await config(8000), browserCheck = await config(8012), restart = await config(8000);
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

test("specialized Vite configs have one owner and retain every build entry", () => {
  assert.deepEqual(readdirSync(root).filter(name => /^vite.*\.config\.ts$/.test(name)), ["vite.config.ts"]);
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
