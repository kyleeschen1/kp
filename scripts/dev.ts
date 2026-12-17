import { spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { resolve } from "node:path";

interface DevProcess {
  name: string;
  command: string;
  args: readonly string[];
  env?: NodeJS.ProcessEnv;
}

const browserTestMode = process.argv.slice(2).includes("--browser-test");
const authoringSaveTestMode = process.argv.slice(2).includes(
  "--authoring-save-test"
);
const isolatedTestMode = browserTestMode || authoringSaveTestMode;
const testApiPort = authoringSaveTestMode ? "4274" : "4174";
const testWebPort = authoringSaveTestMode ? "4273" : "4173";
const reviewRoot = isolatedTestMode
  ? resolve(process.cwd(), "tmp/codex/browser-inbox")
  : process.env["KP_DEV_REVIEW_ROOT"] ??
    resolve(process.cwd(), ".kp/review-logs");

const processes: readonly DevProcess[] = [
  {
    name: "api",
    command: process.execPath,
    // Playwright owns the isolated server lifetime; adding Node watch mode
    // only consumes file descriptors and can exhaust macOS before Vite starts.
    args: isolatedTestMode
      ? ["--disable-warning=ExperimentalWarning", "server/main.ts"]
      : ["--disable-warning=ExperimentalWarning", "--watch", "server/main.ts"],
    env: {
      ...process.env,
      KP_DEV_REVIEW: "1",
      KP_DEV_REVIEW_ROOT: reviewRoot,
      KP_ARTICLE_SOURCE_WRITE: browserTestMode ? "0" : "1",
      ...(isolatedTestMode ? { PORT: testApiPort } : {})
    }
  },
  {
    name: "web",
    command: resolveBin("vite"),
    args: isolatedTestMode
      ? ["--host", "127.0.0.1", "--port", testWebPort, "--strictPort"]
      : [],
    env: isolatedTestMode
      ? {
          ...process.env,
          KP_ISOLATED_BROWSER_TEST: "1",
          API_TARGET: `http://127.0.0.1:${testApiPort}`
        }
      : process.env
  }
];

const children: ChildProcess[] = [];
let shuttingDown = false;

for (const devProcess of processes) {
  const child = spawn(devProcess.command, devProcess.args, {
    env: devProcess.env ?? process.env,
    shell: process.platform === "win32",
    stdio: "inherit"
  });

  children.push(child);

  child.once("error", (error) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    console.error(`[dev] ${devProcess.name} failed to start:`, error);
    stopChildren();
    process.exit(1);
  });

  child.once("exit", (code, signal) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    const reason = signal ?? `code ${code ?? 1}`;
    console.error(`[dev] ${devProcess.name} exited with ${reason}`);
    stopChildren();
    process.exit(code ?? 1);
  });
}

process.once("SIGINT", () => {
  shutdown("SIGINT");
});

process.once("SIGTERM", () => {
  shutdown("SIGTERM");
});

function resolveBin(name: string): string {
  return process.platform === "win32" ? `${name}.cmd` : name;
}

function shutdown(signal: NodeJS.Signals): void {
  if (shuttingDown) {
    return;
  }

  shuttingDown = true;
  console.log(`[dev] received ${signal}; stopping servers`);
  stopChildren();
}

function stopChildren(): void {
  for (const child of children) {
    if (child.killed) {
      continue;
    }

    child.kill();
  }
}
