import { execFile as execFileCallback, spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import {
  selectKpVerificationImpact,
  selectKpVerificationScope,
  type KpVerificationCheck,
  type KpVerificationMode,
  type KpVerificationScope,
  type KpVerificationSelection
} from "./verification-impact.ts";

const execFile = promisify(execFileCallback);

export interface KpVerifyImpactDependencies {
  readonly changedPaths: (staged: boolean) => Promise<readonly string[]>;
  readonly execute: (check: KpVerificationCheck) => Promise<void>;
  readonly write: (output: string) => void;
}

// Only combine the known serial Node suites when the entire discovery
// selection is covered. Hooks, new flags, other commands or lifecycle
// modes preserve the exact original npm invocations and their ordering.
export function serialNotebookChecks(
  selection: KpVerificationSelection,
  scripts: Readonly<Record<string, string>>
): KpVerificationSelection {
  const names = new Set(["check:notebook-authoring", "check:imports", "check:maintenance"]);
  if (selection.mode !== "discovery" || selection.unmatchedPaths.length || selection.checks.length < 2) return selection;
  const prefix = "node --disable-warning=ExperimentalWarning --test --test-concurrency=1 ";
  const files = new Set<string>();
  for (const { command } of selection.checks) {
    const [npm, run, name] = command;
    if (command.length !== 3 || npm !== "npm" || run !== "run" || !name || !names.has(name)) return selection;
    const script = scripts[name];
    if (!script?.startsWith(prefix) || "pre" + name in scripts || "post" + name in scripts) return selection;
    for (const file of script.slice(prefix.length).split(" ")) {
      if (!/^(?:scripts|tests)\/[\w-]+\.test\.ts$/.test(file)) return selection;
      files.add(file);
    }
  }
  const ids = selection.checks.map(check => check.id);
  return { ...selection, checks: [{
    id: ids.join("+"), command: [...prefix.trim().split(" "), ...files], minimumMode: "discovery",
    risk: selection.risk, purpose: "Run every selected notebook test file once in a single serial pass."
  }] };
}

export async function runKpVerifyImpactCli(
  argv: readonly string[],
  dependencies: KpVerifyImpactDependencies = defaultDependencies
): Promise<KpVerificationSelection> {
  const { values } = parseArgs({
    args: [...argv],
    strict: true,
    options: {
      path: { type: "string", multiple: true },
      staged: { type: "boolean", default: false },
      release: { type: "boolean", default: false },
      mode: { type: "string" },
      scope: { type: "string" },
      run: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false }
    }
  });
  const mode = parseMode(values.mode);
  const scope = parseScope(values.scope);
  if (values.release && mode !== undefined) {
    throw new Error("Use either --release or --mode, not both.");
  }
  if (
    scope !== undefined &&
    ((values.path?.length ?? 0) > 0 || values.staged)
  ) {
    throw new Error("--scope cannot be combined with --path or --staged.");
  }
  if (values.help) {
    dependencies.write(helpText);
    return selectKpVerificationImpact([], selectionOptions(mode, values.release));
  }
  const selectedMode = values.release ? "release" : mode;
  const paths = scope === undefined
    ? values.path ?? await dependencies.changedPaths(values.staged)
    : [];
  const selected = scope === undefined
    ? selectKpVerificationImpact(paths, selectionOptions(mode, values.release))
    : selectKpVerificationScope(scope, selectedMode ?? "contract");
  const selection = selected.mode === "discovery" && selected.checks.length > 1
    ? serialNotebookChecks(selected, JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).scripts)
    : selected;
  dependencies.write(`${JSON.stringify({ paths, ...selection }, null, 2)}\n`);
  if (values.run) {
    for (const check of selection.checks) {
      dependencies.write(`\n[verify:impact] ${check.id}\n`);
      await dependencies.execute(check);
    }
  }
  return selection;
}

function selectionOptions(
  mode: KpVerificationMode | undefined,
  release: boolean
): { readonly mode?: KpVerificationMode; readonly release: boolean } {
  return mode === undefined ? { release } : { mode, release };
}

function parseMode(value: string | undefined): KpVerificationMode | undefined {
  if (value === undefined) return undefined;
  if (
    value === "discovery" ||
    value === "contract" ||
    value === "promotion" ||
    value === "release"
  ) return value;
  throw new Error(
    `Unknown verification mode ${JSON.stringify(value)}; expected discovery, contract, promotion, or release.`
  );
}

function parseScope(value: string | undefined): KpVerificationScope | undefined {
  if (value === undefined) return undefined;
  if (value === "equation") return value;
  throw new Error(
    `Unknown verification scope ${JSON.stringify(value)}; expected equation.`
  );
}

async function changedPaths(staged: boolean): Promise<readonly string[]> {
  if (staged) {
    const { stdout } = await execFile("git", ["diff", "--cached", "--name-only"]);
    return lines(stdout);
  }
  const [{ stdout: tracked }, { stdout: untracked }] = await Promise.all([
    execFile("git", ["diff", "--name-only", "HEAD"]),
    execFile("git", ["ls-files", "--others", "--exclude-standard"])
  ]);
  return [...new Set([...lines(tracked), ...lines(untracked)])].sort();
}

async function execute(check: KpVerificationCheck): Promise<void> {
  const [command, ...args] = check.command;
  if (command === undefined) throw new Error(`Verification check ${check.id} has no command`);
  await new Promise<void>((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", shell: false });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${check.id} failed with ${signal ?? `exit ${String(code)}`}`));
    });
  });
}

function lines(value: string): readonly string[] {
  return value.split("\n").map((line) => line.trim()).filter(Boolean);
}

const helpText = `Usage: npm run verify:impact -- [options]

Inspect the selected checks by default. Add --run to execute them sequentially.

  --path <path>  Select from an explicit changed path (repeatable)
  --staged       Inspect staged changes only instead of all working-tree changes
  --mode <mode>  discovery | contract | promotion | release (default: promotion)
  --scope <name> Select a stable subsystem profile; currently equation
  --release      Select the explicit broad release gate
  --run          Execute the selected argv-safe commands in order
`;

const defaultDependencies: KpVerifyImpactDependencies = {
  changedPaths,
  execute,
  write: (output) => process.stdout.write(output)
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await runKpVerifyImpactCli(process.argv.slice(2));
}
