import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import {
  canonicalVerificationCommands,
  verificationCommandAliases
} from "../src/architecture/verification-command-manifest.ts";

const scripts = (JSON.parse(readFileSync("package.json", "utf8")) as {
  readonly scripts: Readonly<Record<string, string>>;
}).scripts;

test("verification tiers and aliases stay executable and discoverable", () => {
  assert.deepEqual(
    canonicalVerificationCommands.slice(0, 4).map(({ tier }) => tier),
    ["inner", "boundary", "promotion", "release"]
  );
  for (const entry of canonicalVerificationCommands) {
    assert.ok(scripts[entry.command], entry.command);
  }
  for (const alias of verificationCommandAliases) {
    assert.equal(scripts[alias.command], `npm run ${alias.target}${alias.forwardArguments ? " --" : ""}`);
    assert.ok(scripts[alias.target], alias.target);
  }
  assert.ok(scripts["verify:commands"]?.includes("list-verification-commands.ts"));
});

test("npm scripts have unique names before JSON parsing can mask a collision", () => {
  const source = ts.parseJsonText("package.json", readFileSync("package.json", "utf8"));
  const first = source.statements[0];
  assert.ok(first && ts.isExpressionStatement(first) && ts.isObjectLiteralExpression(first.expression));
  const keys = new Set<string>();
  for (const field of first.expression.properties) {
    if (!ts.isPropertyAssignment(field) || !ts.isStringLiteral(field.name) || field.name.text !== "scripts") continue;
    assert.ok(ts.isObjectLiteralExpression(field.initializer));
    for (const script of field.initializer.properties) {
      assert.ok(ts.isPropertyAssignment(script) && ts.isStringLiteral(script.name));
      assert.ok(!keys.has(script.name.text), `Duplicate npm script: ${script.name.text}`);
      keys.add(script.name.text);
    }
  }
  assert.deepEqual([...keys].sort(), Object.keys(scripts).sort());
  assert.match(scripts["check:notebook-authoring"] ?? "", /tests\/author-notebook\.test\.ts/);
  assert.match(scripts["check:authoring"] ?? "", /test:authoring-boundaries/);
});
