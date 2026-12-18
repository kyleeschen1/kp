import { kpReaderRouteManifest } from "../src/reader/compiler/reader-route-manifest.ts";

export type KpVerificationRisk = "low" | "medium" | "high";
export type KpVerificationMode =
  | "discovery"
  | "contract"
  | "promotion"
  | "release";
export type KpVerificationScope = "equation";

export interface KpVerificationCheck {
  readonly id: string;
  readonly command: readonly string[];
  readonly risk: KpVerificationRisk;
  readonly purpose: string;
  readonly minimumMode: Exclude<KpVerificationMode, "release">;
}

export interface KpVerificationSelection {
  readonly mode: KpVerificationMode;
  readonly risk: KpVerificationRisk;
  readonly checks: readonly KpVerificationCheck[];
  readonly reasons: readonly string[];
  readonly unmatchedPaths: readonly string[];
}

export interface KpVerificationSelectionOptions {
  readonly mode?: KpVerificationMode;
  readonly release?: boolean;
}

const checks = {
  journeys: check("connected-notebooks", ["npm", "run", "check:journeys"], "medium",
    "Verify notebook references, authoring and private return before integration.", "discovery"),
  readingCost: check("math-reader-cost", ["npm", "run", "measure:notebook-mathematics", "--", "--reader-only"],
    "medium", "Count entry plus selected view and check eager sibling renderers.", "contract"),
  readingTypes: check("math-reader-types", ["npm", "run", "typecheck:fraction-notebook"],
    "medium", "Check the full fraction notebook including its browser tests.", "contract"),
  authoring: check("authoring-quick", ["npm", "run", "check:notebook-authoring"], "medium",
    "Exercise discovery, reusable math, linked playback and notebook resolution serially.", "discovery"),
  imports: check("library-imports", ["npm", "run", "check:imports"], "medium",
    "Check reachable type, dynamic and runtime imports and the extractor contract.", "discovery"),
  maintenance: check("notebook-maintenance", ["npm", "run", "check:maintenance"], "medium",
    "Check notebook launch, recovery, playback, references and tooling serially before promotion.", "discovery"),
  notebookUnit: check('notebook-unit', ['npm', 'run', 'test:notebook'], 'medium', 'Check persistent identity, scope, references and atomic revisions.', 'discovery'),
  notebookTypes: check('notebook-types', ['npm', 'run', 'typecheck:notebook'], 'medium', 'Check the complete notebook consumer and shared numeric guard.', 'discovery'),
  notebookBrowser: check('notebook-browser', ['npm', 'run', 'visual:notebook'], 'medium', 'Exercise local persistence, independent players, draft recovery and reader separation.', 'discovery'),
  notebookBuild: check('notebook-build', ['npm', 'run', 'build:notebook'], 'medium', 'Build both actual notebook entrypoints.', 'contract'),
  matrixSource: check('matrix-source', ['npm', 'run', 'test:matrix-source'], 'medium', 'Preserve matrix source validation, sessions and immutable editions.', 'discovery'),
  playbackVisibility: check(
    "playback-visibility-browser", ["npm", "run", "visual:semantic-cost", "--", "--grep", "visibility|failing pause"],
    "medium", "Exercise document ownership, initial-hidden pause, cancellation and callback isolation.", "discovery"
  ),
  authoringSession: check(
    "authoring-session-unit", ["node", "--test", "tests/prepared-revision-session.test.ts",
      "tests/bayesian-reasoning-authoring.test.ts", "tests/composed-algebra-session-v2.test.ts",
      "tests/composed-algebra-session.test.ts", "tests/common-factor-session.test.ts", "tests/authoring-preview-boundary.test.ts"],
    "medium", "Check issued authority, invalidation, supersession and preview dependency ownership.", "discovery"
  ),
  authoringPreview: check(
    "authoring-preview-browser", ["npm", "run", "visual:authoring-entrypoints", "--", "--grep", "staged preview|Bayes author apply|R4B lifecycle"],
    "medium", "Exercise actual DOM staging, failure cleanup and repeated native revision swaps.", "discovery"
  ),
  algebraPreview: check(
    "algebra-preview-browser", ["npm", "run", "visual:composed-algebra", "--", "--grep", "both extended sources download|composed authoring applies|composed remount"],
    "medium", "Preserve both algebra hosts through source reload, Apply and stale-owner release.", "promotion"
  ),
  factorPreview: check(
    "factor-preview-browser", ["npm", "run", "visual:common-factor-authoring", "--", "--project=chromium", "--grep", "repeated Apply"],
    "medium", "Preserve common-factor Apply, disposal and reduced motion.", "promotion"
  ),
  authoringBoundaries: check(
    "authoring-boundaries-unit", ["npm", "run", "test:authoring-boundaries"],
    "medium", "Check complete source examples, semantic authority and import boundaries.", "discovery"
  ),
  authoringCosts: check(
    "authoring-consumer-costs", ["npm", "run", "measure:authoring-boundaries", "--", "--check", "--types"],
    "medium", "Budget every complete authoring consumer without rerunning its selected unit suite."
  ),
  focusInputUnit: check(
    "focus-input-unit", ["npm", "run", "test:focus-deck-multi-card"], "medium",
    "Exercise card models, ownership and revocable travel without a browser.", "discovery"
  ),
  focusInputBrowser: check(
    "focus-input-browser",
    ["npm", "run", "visual:focus-deck-input", "--", "--grep", "TypeScript|deferred|slider keyboard|native scroll sampling|mouse drag swipes|horizontal trackpad"],
    "high", "Pressure the shared input owner through tax, code and deferred native callers.", "promotion"
  ),
  gradientInputBrowser: check(
    "gradient-input-browser",
    ["npm", "run", "visual:gradient-contour", "--", "--grep", "shared wheel owner|primary visual checkpoint|phone and reduced motion"],
    "high", "Preserve the checkpoint-clock caller and endpoint history containment.", "promotion"
  ),
  theseus: check(
    "theseus-validate",
    ["npm", "run", "theseus", "--", "workspace", "validate"],
    "low",
    "Validate durable project state and run-contract evidence.",
    "discovery"
  ),
  protocol: check(
    "protocol-typecheck",
    ["npm", "run", "typecheck:protocols"],
    "medium",
    "Type-check public protocol contracts in isolation."
  ),
  reviewUnit: check(
    "dev-review-unit",
    [
      "node", "--disable-warning=ExperimentalWarning", "--test",
      "server/dev-review-config.test.ts",
      "server/dev-review-derived-index.test.ts",
      "server/dev-review-http-adapter.test.ts",
      "server/dev-review-inbox.test.ts",
      "server/dev-review-legacy-round-migration.test.ts",
      "server/dev-review-lifecycle.test.ts",
      "server/dev-review-query.test.ts",
      "server/dev-review-round-inbox.test.ts",
      "server/dev-review-store.test.ts",
      "scripts/dev-review-cli.test.ts",
      "tests/dev-review-acceptance.test.ts",
      "tests/dev-review-client.test.ts",
      "tests/dev-review-protocol.test.ts",
      "tests/dev-review-v2-protocol.test.ts"
    ],
    "medium",
    "Exercise the append-only review protocol, store, transport, query, and CLI seams."
  ),
  reviewBrowser: check(
    "dev-review-browser",
    ["npx", "playwright", "test", "tests/dev-review-shell.browser.spec.ts", "--project=chromium"],
    "medium",
    "Exercise the visible review shell and submission counter.",
    "promotion"
  ),
  productionClosure: check(
    "dev-review-production-closure",
    ["npm", "run", "check:dev-review-production"],
    "high",
    "Prove development review tooling remains unreachable in production.",
    "promotion"
  ),
  readerProductionClosure: check(
    "reader-production-closure",
    ["npm", "run", "check:reader-production"],
    "high",
    "Prove the route manifest and deployed reader pages form an exact build-only closure.",
    "promotion"
  ),
  readerBudgets: check(
    "reader-route-budgets",
    ["npm", "run", "check:reader-budgets"],
    "high",
    "Enforce each manifest route's compiled HTML and transitive runtime payload baseline.",
    "promotion"
  ),
  typecheck: check(
    "typecheck",
    ["npm", "run", "typecheck"],
    "medium",
    "Check repository-wide TypeScript boundaries."
  ),
  typecheckApp: check(
    "typecheck-app",
    [
      "node", "node_modules/typescript/bin/tsc", "--project",
      "config/typescript/tsconfig.app.json", "--noEmit"
    ],
    "medium",
    "Type-check framework-neutral application TypeScript without invoking Svelte analysis."
  ),
  typecheckNode: check(
    "typecheck-node",
    [
      "node", "node_modules/typescript/bin/tsc", "--project",
      "config/typescript/tsconfig.node.json", "--noEmit"
    ],
    "medium",
    "Type-check Node tooling without invoking application or Svelte analysis."
  ),
  inference: check(
    "inference-contracts",
    ["npm", "run", "check:inference"],
    "medium",
    "Enforce the frozen TypeScript inference-cost ceilings.",
    "discovery"
  ),
  inferenceBudgetUnit: check(
    "inference-budget-unit",
    [
      "node", "--disable-warning=ExperimentalWarning", "--test",
      "tests/typescript-inference-budget.test.ts"
    ],
    "low",
    "Protect measured inference headroom and lightweight type ownership.",
    "discovery"
  ),
  semanticStateUnit: check(
    "semantic-state-unit",
    ["npm", "run", "test:semantic-state"],
    "medium",
    "Exercise persistent identity, version, snapshot, and transaction laws."
  ),
  architecture: check(
    "architecture",
    ["npm", "run", "check:architecture"],
    "high",
    "Check domain and reader import boundaries."
  ),
  animationConvergence: check(
    "semantic-animation-convergence",
    ["npm", "run", "test:semantic-animation-convergence"],
    "high",
    "Exercise typed profiles, sampled frames, clocks, projections, and canonical animation laws."
  ),
  equationMotionProtocol: check(
    "equation-motion-protocol",
    [
      "node", "--disable-warning=ExperimentalWarning", "--test",
      "tests/equation-motion-vocabulary.test.ts",
      "tests/equation-extension-registry.test.ts",
      "tests/equation-extension-pack-validator.test.ts",
      "tests/equation-motif-invocation.test.ts",
      "tests/equation-recipe-composition.test.ts",
      "tests/semantic-motion-compiler-contract.test.ts"
    ],
    "medium",
    "Exercise nominal equation vocabulary and renderer-neutral motion compiler contracts."
  ),
  equationExtensionDispatch: check(
    "equation-extension-dispatch",
    ["npm", "run", "test:equation-extension-dispatch"],
    "high",
    "Prove generated literal dispatch freshness, closure, imports, and fail-closed lookup."
  ),
  catalogueUnit: check(
    "svelte-catalogue-unit",
    ["npm", "run", "test:svelte-catalogue-shell"],
    "medium",
    "Exercise catalogue selection, lazy capabilities, stage hosting, and navigation."
  ),
  catalogueCapabilityBrowser: check(
    "catalogue-capability-browser",
    ["npm", "run", "test:browser:animation-equation-capability"],
    "high",
    "Prove lazy equation and graph capability loading retains stable stage geometry.",
    "promotion"
  ),
  catalogueBundle: check(
    "catalogue-bundle-boundary",
    ["npm", "run", "check:animation-library-bundle-boundary"],
    "high",
    "Enforce lazy catalogue and specialized capability payload ceilings.",
    "promotion"
  ),
  publication: check(
    "economics-publication",
    ["npm", "run", "check:economics-demand-shift-publication"],
    "medium",
    "Prove the checked-in economics publication matches its Article source."
  ),
  focusedVisual: check(
    "focused-visual",
    ["npm", "run", "visual:linear-equation"],
    "high",
    "Capture the canonical motion exemplar at deterministic checkpoints.",
    "discovery"
  ),
  functionWrapVisual: check(
    "function-wrap-visual",
    ["npm", "run", "visual:function-wrap"],
    "medium",
    "Capture the function-wrap exemplar through its current catalogue route.",
    "discovery"
  ),
  functionWrapBrowser: check(
    "function-wrap-browser",
    ["npm", "run", "test:browser:function-wrap-adapter"],
    "high",
    "Exercise reduced motion, native endpoints, backward seek, and accessibility for function wrap.",
    "promotion"
  ),
  functionWrapContract: check(
    "function-wrap-contract",
    [
      "node", "--disable-warning=ExperimentalWarning", "--test",
      "tests/function-wrap-motif-authority.test.ts",
      "tests/function-wrap-invocation.test.ts",
      "tests/equation-motion-vocabulary.test.ts",
      "tests/native-katex-operation-choreography.test.ts",
      "tests/kp-function-wrap-choreography.test.ts",
      "tests/kp-function-wrap-animation-asset.test.ts",
      "tests/log-product-transit-session.test.ts"
    ],
    "medium",
    "Protect single motif authority, canonical callers, and renderer-neutral function-wrap laws."
  ),
  logarithmChangeOfBaseUnit: check(
    "logarithm-change-of-base-unit",
    ["npm", "run", "test:logarithm-change-of-base"],
    "medium",
    "Exercise verified change-of-base semantics, endpoints, transit, and seek laws.",
    "discovery"
  ),
  logarithmChangeOfBaseBrowser: check(
    "logarithm-change-of-base-browser",
    ["npm", "run", "test:browser:logarithm-change-of-base"],
    "high",
    "Pressure the canonical and structurally different change-of-base callers in Chromium.",
    "promotion"
  ),
  logProductUnit: check(
    "log-product-unit",
    ["npm", "run", "test:log-product"],
    "medium",
    "Exercise log-product semantics, lineage, material roles, endpoints, and transit laws.",
    "discovery"
  ),
  logProductVisual: check(
    "log-product-visual",
    ["npm", "run", "visual:log-product"],
    "medium",
    "Capture the bounded flat and material-depth log-product comparators.",
    "discovery"
  ),
  browserTestHostSmoke: check(
    "browser-test-host-smoke",
    [
      "npx", "playwright", "test", "tests/legacy-root-route.browser.spec.ts",
      "--project=chromium", "--workers=1"
    ],
    "medium",
    "Prove the isolated non-watching browser-test host starts and serves routes.",
    "promotion"
  ),
  nativeKatexPaintUnit: check(
    "native-katex-paint-unit",
    ["npm", "run", "test:real-katex-glyph-compositor"],
    "medium",
    "Exercise painted-glyph observation, settlement, and endpoint capture.",
    "discovery"
  ),
  canonicalEquationRendererUnit: check(
    "canonical-equation-renderer-unit",
    ["npm", "run", "test:canonical-equation-renderer"],
    "high",
    "Protect canonical compositor ownership, lineage, readiness, and source budgets.",
    "contract"
  ),
  equationPreservation: check(
    "equation-surface-preservation",
    ["npm", "run", "test:equation-surface-preservation"],
    "medium",
    "Protect equation semantics, endpoints, clocks, renderers, and sampled-frame obligations.",
    "discovery"
  ),
  readerConformance: check(
    "reader-conformance",
    ["npm", "run", "test:browser:reader-conformance"],
    "high",
    "Exercise shared reader hydration, URL, TOC, review, narrow-fit, and searchability laws.",
    "promotion"
  ),
  distributionUnit: check(
    "distribution-motion-laws",
    [
      "node", "--test",
      "tests/distribution-area-layout.test.ts",
      "tests/distribution-area-motion-plan.test.ts",
      "tests/distribution-area-width-motion-plan.test.ts",
      "tests/distribution-area-temporal-laws.test.ts",
      "tests/indexed-progress-schedule.test.ts"
    ],
    "medium",
    "Exercise distribution topology, measured layout, scheduling, continuity, and reverse laws."
  ),
  distributionVisual: check(
    "distribution-visual",
    ["npm", "run", "visual:distribution-area"],
    "high",
    "Exercise distribution motion, direction, URL, review, TOC, and responsive browser behavior.",
    "discovery"
  ),
  publicTypeScript: check(
    "public-typescript",
    ["npm", "run", "verify:public-typescript"],
    "high",
    "Type-check, test, build, budget, and browser-check the bounded public TypeScript route.",
    "promotion"
  ),
  publicFractionComposition: check(
    "public-fraction-composition",
    ["npm", "run", "verify:public-fraction-composition"],
    "high",
    "Type-check, test, build, and browser-check the bounded public symbolic route.",
    "promotion"
  ),
  publicTypeScriptInfrastructure: check(
    "public-typescript-infrastructure",
    [
      "node", "--disable-warning=ExperimentalWarning", "--test",
      "scripts/verification-impact.test.ts",
      "scripts/verify-impact.test.ts",
      "tests/pre-expansion-health-commands.test.ts"
    ],
    "medium",
    "Exercise focused verification selection and release-command composition."
  ),
  typeScriptRefactor: check(
    "typescript-refactor",
    ["npm", "run", "test:typescript-refactor"],
    "medium",
    "Exercise the canonical TypeScript refactor semantics, motion, rendering, and public projection."
  ),
  skill: check(
    "skill-validate",
    [
      "/Users/kyleeschen/.codex/skills/.system/skill-creator/scripts/quick_validate.py",
      "/Users/kyleeschen/.codex/skills/kp-review-logs"
    ],
    "low",
    "Validate personal skill structure and metadata.",
    "discovery"
  ),
  test: check(
    "test",
    ["npm", "test"],
    "high",
    "Run the complete deterministic unit and architecture suite."
  ),
  build: check(
    "build",
    ["npm", "run", "build:bundle"],
    "high",
    "Build the production application after the separately selected typecheck.",
    "promotion"
  ),
  equationRelease: check(
    "equation-release",
    ["npm", "run", "health:pre-expansion:release"],
    "high",
    "Run the broad pre-expansion release closure after equation infrastructure changes.",
    "promotion"
  )
} as const;

interface KpVerificationRule {
  readonly id: string;
  readonly matches: (path: string) => boolean;
  readonly checks: readonly KpVerificationCheck[];
  readonly reason: string;
}

const rules: readonly KpVerificationRule[] = [
  {
    id: "connected-notebooks",
    matches: path => ["src/fraction-notebook/journey-address.ts", "src/fraction-notebook/journey-compose.ts",
      "src/fraction-notebook/journey-author.ts", "src/fraction-notebook/journey-revision.ts", "src/fraction-notebook/journey-transfer.ts", "src/fraction-notebook/journey-store.ts",
      "src/fraction-notebook/journey-search.ts", "src/fraction-notebook/journey-proposal.ts", "src/fraction-notebook/journey-recombine.ts",
      "src/fraction-notebook/journey-practice.ts", "src/fraction-notebook/journey-attempts.ts",
      "src/fraction-notebook/journey-place.ts", "src/fraction-notebook/journey-return.ts", "scripts/author-journey.ts"].includes(path) ||
      /^content\/authoring\/journeys\/requests\/[a-z-]+\.json$/.test(path) ||
      /^content\/authoring\/journeys\/(?:(?:evidence|practice)\/)?[a-z-]+\.ts$/.test(path) || /^tests\/fraction-notebook-journey-[a-z-]+\.test\.ts$/.test(path),
    checks: [checks.journeys, checks.readingTypes, checks.typecheck, checks.test, checks.build],
    reason: "Run the connected notebook checks on the selected boundary. Unmatched changes retain full integration."
  },
  {
    id: "math-readings",
    matches: path => /^src\/fraction-notebook\/(?:(?:matrix|quadratic|projection|composition|object|math)-reading|math-preview|math-document|math-notebook-import|(?:composition|projection|matrix|math)-notebook)\.ts$/.test(path) ||
      ["scripts/notebook-reading-cost.ts", "scripts/measure-notebook-mathematics.ts"].includes(path),
    checks: [checks.authoring, checks.imports, checks.readingTypes, checks.readingCost, checks.typecheck, checks.test, checks.build],
    reason: "Exercise the author and renderer boundaries together. Verify the selected reader in the actual build at contract time."
  },
  {
    id: "authoring-quick",
    matches: path => ["scripts/find-math.ts", "src/math-discovery/query.ts", "scripts/notebook-examples.ts", "src/fraction-notebook/author.ts", "src/fraction-notebook/notebook-examples.ts", "scripts/author-notebook.ts", "tests/author-notebook.test.ts", "tests/notebook-mathematics-journeys.test.ts", "src/fraction-notebook/matrix-insertion.ts",
      "src/fraction-notebook/matrix-source.ts"].includes(path) || /^(?:src\/math-discovery\/(?:catalog|public-api|library)|src\/fraction-notebook\/(?:admitted|projection|composition)-runtime|tests\/(?:projection-notebook|composition-notebook|math-library|math-discovery)\.test)\.ts$/.test(path),
    checks: [checks.authoring, checks.typecheck, checks.test, checks.build],
    reason: "Use the serial authoring fixtures for discovery. Preserve broad integration checks."
  },
  {
    id: "library-imports",
    matches: path => ["scripts/typescript-import-extractor.ts", "scripts/typescript-import-extractor.test.ts",
      "tests/library-lanes.test.ts"].includes(path),
    checks: [checks.imports, checks.typecheck, checks.architecture, checks.test, checks.build],
    reason: "Changing import extraction needs focused resolution cases and complete architecture verification before promotion."
  },
  {
    id: "notebook-maintenance",
    matches: path => /^(?:src\/fraction-notebook\/(?:app|commands|editor|source-editor|storage|workspace|projection-view|composition-view|explanation-playback)|src\/editor-chat\/(?:launcher|panel)|tests\/(?:notebook-launch|fraction-notebook-(?:integrity|playback))\.test)\.ts$/.test(path),
    checks: [checks.maintenance, checks.typecheck, checks.test, checks.build],
    reason: "Known notebook maintenance paths have a serial discovery check. Keep all broad promotion checks."
  },
  {
    id: 'notebook-proof',
    matches: path => path.startsWith('src/notebook/') || path.startsWith('content/notebooks/') || path.startsWith('experiments/notebook/') ||
      /^tests\/notebook(?:-resolution)?(?:\.browser\.spec|\.test)\.ts$/.test(path) ||
      ['config/playwright/playwright.notebook.config.ts', 'config/vite/vite.notebook.config.ts', 'config/typescript/tsconfig.notebook.json'].includes(path),
    checks: [checks.notebookUnit, checks.notebookTypes, checks.notebookBrowser, checks.notebookBuild],
    reason: 'The bounded two-notebook proof has a complete consumer and browser lane; unknown shared owners still retain broad gates.'
  },
  {
    id: 'matrix-numeric-admission',
    matches: path => ['src/authoring/matrix-columns/numeric-support.ts', 'src/authoring/matrix-columns/compile.ts'].includes(path),
    checks: [checks.matrixSource, checks.notebookUnit, checks.notebookTypes, checks.notebookBrowser, checks.notebookBuild],
    reason: 'Both file authoring and notebook bindings consume the same numeric-presentation guard.'
  },
  {
    id: "playback-visibility",
    matches: path => path === "src/reader/runtime/playback-visibility.ts" || path === "tests/semantic-cost.browser.spec.ts",
    checks: [checks.playbackVisibility, checks.typecheck],
    reason: "Shared document visibility needs a real browser even in discovery."
  },
  {
    id: "prepared-revision",
    matches: path => ["src/authoring/prepared-revision-session.ts", "src/authoring/staged-preview.ts",
      "tests/prepared-revision-session.test.ts", "tests/staged-preview.browser.spec.ts",
      "tests/authoring-preview-boundary.test.ts"].includes(path),
    checks: [checks.authoringSession, checks.authoringPreview, checks.typecheck, checks.authoringCosts, checks.build, checks.algebraPreview, checks.factorPreview],
    reason: "Revision authority and temporary DOM must preserve real editor lifetimes."
  },
  {
    id: "authoring-capabilities",
    matches: path => path.startsWith("src/authoring/algebra/") || path === "src/authoring/algebra.ts" ||
      path === "src/math/authoring/matrices.ts",
    checks: [checks.authoringBoundaries, checks.typecheck, checks.authoringCosts, checks.build],
    reason: "Concise capabilities retain complete source, compile and editing consumers."
  },
  {
    id: "focus-input-authority",
    matches: path => [
      "src/tutorial/focus-deck-native-input.ts",
      "src/tutorial/focus-deck-checkpoint-playback.ts",
      "src/tutorial/focus-deck-beat-navigation.ts",
      "tests/focus-deck-travel-playback.test.ts"
    ].includes(path),
    checks: [checks.focusInputUnit, checks.typecheck, checks.build, checks.focusInputBrowser, checks.gradientInputBrowser],
    reason: "The bounded shared input owner changed; verify its three actual clock/projection callers."
  },
  {
    id: "semantic-state-kernel",
    matches: (path) =>
      path.startsWith("src/semantic-state/") ||
      path.startsWith("tests/semantic-state-") ||
      path === "tests/semantic-entity-version-store.test.ts" ||
      path.startsWith("tests/type-fixtures/semantic-state-") ||
      path === "tests/type-fixtures/semantic-entity-version-store.ts",
    checks: [checks.semanticStateUnit, checks.typecheck, checks.architecture],
    reason: "The internal persistent semantic-state kernel or its laws changed."
  },
  {
    id: "browser-test-host",
    matches: (path) =>
      path === "scripts/dev.ts" || path === "playwright.config.ts",
    checks: [checks.typecheckNode, checks.browserTestHostSmoke],
    reason: "The shared Playwright host lifecycle or isolation policy changed."
  },
  {
    id: "inference-contract",
    matches: isInferenceContractPath,
    checks: [checks.inference, checks.inferenceBudgetUnit, checks.typecheckApp],
    reason: "A TypeScript inference budget or lightweight paint-contract boundary changed."
  },
  {
    id: "logarithm-change-of-base",
    matches: isLogarithmChangeOfBasePath,
    checks: [
      checks.logarithmChangeOfBaseUnit,
      checks.typecheckApp,
      checks.architecture,
      checks.logarithmChangeOfBaseBrowser
    ],
    reason: "The bounded change-of-base semantic, compositor, or exemplar family changed."
  },
  {
    id: "log-product-material",
    matches: isLogProductMaterialPath,
    checks: [
      checks.equationPreservation,
      checks.logProductUnit,
      checks.typecheckApp,
      checks.logProductVisual,
      checks.catalogueCapabilityBrowser,
      checks.catalogueBundle
    ],
    reason: "The bounded log-product material-depth exemplar changed."
  },
  {
    id: "native-katex-renderer",
    matches: (path) =>
      path.startsWith("src/rendering/native-katex-") &&
      !isInferenceContractPath(path),
    checks: [
      checks.nativeKatexPaintUnit,
      checks.canonicalEquationRendererUnit,
      checks.typecheckApp,
      checks.architecture
    ],
    reason: "A shared native-KaTeX paint, ownership, or settlement contract changed."
  },
  {
    id: "equation-extension-dispatch",
    matches: (path) =>
      path.includes("equation-extension-dispatch") ||
      path === "src/generated/equation-extension-dispatch.generated.ts",
    checks: [
      checks.equationExtensionDispatch,
      checks.typecheck,
      checks.architecture,
      checks.catalogueBundle
    ],
    reason: "Generated equation extension dispatch or its declaration closure changed."
  },
  {
    id: "equation-motion-protocol",
    matches: (path) => path.startsWith("src/domain-ir/"),
    checks: [
      checks.equationPreservation,
      checks.equationMotionProtocol,
      checks.typecheck,
      checks.architecture
    ],
    reason: "Renderer-neutral equation motion protocol or compiler authority changed."
  },
  {
    id: "function-wrap-presentation",
    matches: isFunctionWrapPath,
    checks: [
      checks.equationPreservation,
      checks.functionWrapContract,
      checks.typecheck,
      checks.architecture,
      checks.functionWrapVisual,
      checks.functionWrapBrowser
    ],
    reason: "Function-wrap authority, rendering, or checkpoint coverage changed."
  },
  {
    id: "public-typescript-infrastructure",
    matches: (path) =>
      path === "scripts/verification-impact.ts" ||
      path === "scripts/verification-impact.test.ts" ||
      path === "scripts/verify-impact.test.ts" ||
      path === "tests/pre-expansion-health-commands.test.ts",
    checks: [checks.publicTypeScriptInfrastructure],
    reason: "Focused verification routing or explicit release composition changed."
  },
  {
    id: "public-fraction-composition",
    matches: isPublicFractionCompositionPath,
    checks: [checks.publicFractionComposition],
    reason: "The bounded public symbolic projection changed."
  },
  {
    id: "public-typescript",
    matches: isPublicTypeScriptPath,
    checks: [checks.publicTypeScript],
    reason: "The bounded public TypeScript projection or its focused verification lane changed."
  },
  {
    id: "typescript-refactor",
    matches: isTypeScriptRefactorPath,
    checks: [checks.typeScriptRefactor, checks.publicTypeScript],
    reason: "The canonical TypeScript refactor that powers the public projection changed."
  },
  {
    id: "theseus-state",
    matches: (path) => path === "theseus.config.json" || path.startsWith("docs/theseus/"),
    checks: [checks.theseus],
    reason: "Theseus state changed."
  },
  {
    id: "protocol-contract",
    matches: (path) => path.startsWith("protocols/"),
    checks: [checks.protocol, checks.reviewUnit, checks.typecheck],
    reason: "A public protocol contract changed."
  },
  {
    id: "review-service",
    matches: (path) => path.startsWith("server/dev-review-") || path.startsWith("scripts/dev-review-cli"),
    checks: [checks.reviewUnit, checks.typecheck, checks.productionClosure],
    reason: "The review persistence, transport, or operator surface changed."
  },
  {
    id: "review-client",
    matches: (path) => path.startsWith("src/dev-review/") || path.startsWith("tests/dev-review-"),
    checks: [checks.reviewUnit, checks.reviewBrowser, checks.typecheck, checks.productionClosure],
    reason: "The visible review experience or browser contract changed."
  },
  {
    id: "reader-system",
    matches: (path) =>
      path.startsWith("src/reader/") ||
      readerLessonSourcePaths.has(path) ||
      path === "vite.config.ts",
    checks: [
      checks.typecheck,
      checks.architecture,
      checks.readerConformance,
      checks.build,
      checks.readerProductionClosure,
      checks.readerBudgets,
      checks.productionClosure
    ],
    reason: "A manifest reader source, compiler, runtime, renderer, or build route changed."
  },
  {
    id: "equation-presentation-profile",
    matches: (path) =>
      path.includes("equation-presentation-profile") ||
      path.includes("equation-presentation-policy"),
    checks: [checks.typecheck, checks.architecture, checks.animationConvergence],
    reason: "Typed equation presentation policy or profiles changed."
  },
  {
    id: "catalogue-capability",
    matches: (path) =>
      path.startsWith("src/animation/catalog-packs/") ||
      path.includes("catalog-loader") ||
      path.includes("selected-surface-capability") ||
      path.includes("animation-catalogue-selection-preparation"),
    checks: [
      checks.typecheck,
      checks.architecture,
      checks.catalogueUnit,
      checks.catalogueCapabilityBrowser,
      checks.catalogueBundle
    ],
    reason: "A lazy catalogue data or renderer capability boundary changed."
  },
  {
    id: "catalogue-stage-reservation",
    matches: (path) =>
      path.includes("animation-catalogue-font-reservation") ||
      path.includes("animation-catalogue-shell.css") ||
      path.includes("KpSvelteCatalogueExemplar.svelte"),
    checks: [
      checks.typecheck,
      checks.catalogueUnit,
      checks.catalogueCapabilityBrowser,
      checks.catalogueBundle
    ],
    reason: "Catalogue reservation, typography, or persistent stage geometry changed."
  },
  {
    id: "animation-ownership-seam",
    matches: (path) =>
      (path.startsWith("src/architecture/") &&
        !isInferenceContractPath(path)) ||
      path.startsWith("scripts/check-semantic-animation-boundaries"),
    checks: [checks.typecheck, checks.architecture],
    reason: "An executable animation ownership or compatibility seam changed."
  },
  {
    id: "compiled-publication",
    matches: (path) =>
      (path.endsWith(".kp.md") && !isPublicTypeScriptPath(path)) ||
      path.includes("publication.generated.json") ||
      path.includes("compile-economics-demand-shift-publication"),
    checks: [checks.publication, checks.typecheck],
    reason: "Article source or a checked-in compiled publication changed."
  },
  {
    id: "distribution-exemplar",
    matches: (path) =>
      path.includes("distribution-area") ||
      path === "src/animation/indexed-progress-schedule.ts",
    checks: [checks.typecheck, checks.distributionUnit, checks.distributionVisual],
    reason: "The distribution exemplar or its compositional schedule changed."
  },
  {
    id: "visual-runtime",
    matches: (path) =>
      path.startsWith("src/semantic-reader/") ||
      (path.startsWith("src/animation/") &&
        path !== "src/animation/indexed-progress-schedule.ts" &&
        !isTypeScriptRefactorPath(path) &&
        !isFunctionWrapPath(path) &&
        !isLogProductMaterialPath(path)) ||
      (!path.startsWith("src/domain-ir/") &&
        !path.includes("equation-extension-dispatch") &&
        !isFunctionWrapPath(path) &&
        !isLogProductMaterialPath(path) &&
        !isInferenceContractPath(path) &&
        !path.startsWith("src/rendering/native-katex-") &&
        (path.includes("equation") || path.includes("visual"))),
    checks: [
      checks.equationPreservation,
      checks.typecheck,
      checks.focusedVisual
    ],
    reason: "A motion, equation, or visual-rendering path changed."
  },
  {
    id: "architecture",
    matches: (path) => path.startsWith("domains/") || path.startsWith("providers/"),
    checks: [checks.typecheck, checks.architecture],
    reason: "A domain or provider boundary changed."
  },
  {
    id: "personal-skill",
    matches: (path) => path.includes("/.codex/skills/") || path.startsWith("skill:"),
    checks: [checks.skill],
    reason: "A personal Codex skill changed."
  },
  {
    id: "build-surface",
    matches: (path) =>
      path === "package.json" ||
      path === "package-lock.json" ||
      (path.startsWith("vite.config") && !isFocusedPublicPath(path)) ||
      ((path.startsWith("tsconfig") || path.startsWith("config/typescript/")) && !isFocusedPublicPath(path)),
    checks: [checks.typecheck, checks.test, checks.build],
    reason: "A package, compiler, or build surface changed."
  }
];

const releaseChecks = [
  checks.theseus,
  checks.protocol,
  checks.reviewUnit,
  checks.reviewBrowser,
  checks.productionClosure,
  checks.readerProductionClosure,
  checks.readerBudgets,
  checks.typecheck,
  checks.architecture,
  checks.test,
  checks.build
] as const;

const equationScopeChecks = Object.freeze({
  discovery: Object.freeze([
    checks.equationPreservation,
    checks.equationExtensionDispatch
  ]),
  contract: Object.freeze([
    checks.equationPreservation,
    checks.equationExtensionDispatch,
    checks.equationMotionProtocol,
    checks.typecheck,
    checks.architecture
  ]),
  promotion: Object.freeze([
    checks.equationPreservation,
    checks.equationExtensionDispatch,
    checks.equationMotionProtocol,
    checks.typecheck,
    checks.architecture,
    checks.catalogueCapabilityBrowser,
    checks.catalogueBundle
  ]),
  release: Object.freeze([checks.equationRelease])
} satisfies Readonly<Record<
  KpVerificationMode,
  readonly KpVerificationCheck[]
>>);

const readerLessonSourcePaths = new Set<string>(
  kpReaderRouteManifest.map((descriptor) => descriptor.sourcePath)
);

function isPublicTypeScriptPath(path: string): boolean {
  return path.startsWith("src/public-web/typescript-free-shipping-") ||
    path === "content/lessons/typescript-free-shipping.kp.md" ||
    path === "content/lessons/typescript-free-shipping.kp.lock.json" ||
    path === "learn/code/free-shipping/index.html" ||
    path === "tests/typescript-free-shipping-publication.test.ts" ||
    path === "tests/typescript-free-shipping-public.browser.spec.ts" ||
    path === "scripts/check-public-typescript-budgets.ts" ||
    path === "config/vite/vite.public-typescript.config.ts" ||
    path === "config/playwright/playwright.public-typescript.config.ts" ||
    path === "config/typescript/tsconfig.public-typescript.json";
}

function isPublicFractionCompositionPath(path: string): boolean {
  return path.startsWith("src/public-web/fraction-composition-public") ||
    path === "learn/math/fraction-composition/index.html" ||
    path === "tests/fraction-composition-publication.test.ts" ||
    path === "tests/fraction-composition-public.browser.spec.ts" ||
    path === "config/vite/vite.public-fraction-composition.config.ts" ||
    path === "config/playwright/playwright.public-fraction-composition.config.ts" ||
    path === "config/typescript/tsconfig.public-fraction-composition.json";
}

function isFocusedPublicPath(path: string): boolean {
  return isPublicTypeScriptPath(path) ||
    isPublicFractionCompositionPath(path);
}

function isLogProductMaterialPath(path: string): boolean {
  return path.startsWith("src/animation/log-product-material-depth-") ||
    path === "src/rendering/log-product-material-depth-dom.ts" ||
    path === "src/editor/log-product-surface-adapter.ts" ||
    path === "src/editor/log-product-surface.css" ||
    path === "scripts/capture-log-product.ts" ||
    path.startsWith("tests/log-product-material-depth-");
}

function isTypeScriptRefactorPath(path: string): boolean {
  return path.startsWith("src/animation/typescript-refactor-") ||
    path.startsWith("src/rendering/typescript-refactor-") ||
    path.startsWith("src/semantic/typescript-refactor-") ||
    path.startsWith("src/semantic/typescript-free-shipping-") ||
    (path.startsWith("tests/typescript-") &&
      !isPublicTypeScriptPath(path));
}

function isFunctionWrapPath(path: string): boolean {
  return path.includes("function-wrap");
}

function isLogarithmChangeOfBasePath(path: string): boolean {
  return path.includes("logarithm-change-of-base");
}

function isInferenceContractPath(path: string): boolean {
  return path === "src/architecture/typescript-inference-budget.ts" ||
    path === "src/rendering/equation-motion-occlusion-types.ts" ||
    path === "src/rendering/equation-material-layer-types.ts" ||
    path === "src/rendering/native-katex-scene-track-contract.ts" ||
    path === "scripts/check-inference-contracts.ts" ||
    path === "tests/typescript-inference-budget.test.ts" ||
    path === "config/typescript/tsconfig.inference.json" ||
    path.startsWith("tests/type-fixtures/");
}

/**
 * Maps touched paths to the smallest known-safe gate. Unknown paths deliberately
 * fail broad: saving a few minutes is not worth silently skipping a new subsystem.
 */
export function selectKpVerificationImpact(
  paths: readonly string[],
  options: KpVerificationSelectionOptions = {}
): KpVerificationSelection {
  const mode = options.release ? "release" : options.mode ?? "promotion";
  if (mode === "release") {
    return {
      mode,
      risk: "high",
      checks: releaseChecks,
      reasons: ["Release verification explicitly requests the broad repository gate."],
      unmatchedPaths: []
    };
  }

  const normalizedPaths = [...new Set(paths.map(normalizePath).filter(Boolean))].sort();
  const selected = new Map<string, KpVerificationCheck>();
  const reasons: string[] = [];
  const unmatchedPaths: string[] = [];
  const boundedPackageJson = normalizedPaths.includes("package.json") &&
    normalizedPaths.some((path) => isPublicTypeScriptPath(path) ||
      path === "scripts/verification-impact.ts" ||
      path === "tests/pre-expansion-health-commands.test.ts");
  for (const path of normalizedPaths) {
    if (path === "package.json" && boundedPackageJson) {
      reasons.push(
        "package.json is covered by the bounded public TypeScript and verification-infrastructure gates."
      );
      continue;
    }
    const matchingRules = rules.filter((rule) => rule.matches(path));
    if (matchingRules.length === 0) {
      unmatchedPaths.push(path);
      continue;
    }
    for (const rule of matchingRules) {
      reasons.push(`${rule.id}: ${rule.reason}`);
      for (const candidate of rule.checks) selected.set(candidate.id, candidate);
    }
  }
  if (unmatchedPaths.length > 0 || normalizedPaths.length === 0) {
    selected.set(checks.typecheck.id, checks.typecheck);
    selected.set(checks.test.id, checks.test);
    selected.set(checks.build.id, checks.build);
    reasons.push(
      normalizedPaths.length === 0
        ? "No changed paths were supplied, so the selector chose the broad safe gate."
        : "At least one path has no focused rule, so the selector chose the broad safe gate."
    );
  }
  const selectedChecks = [...selected.values()];
  const checksForMode = unmatchedPaths.length > 0 || normalizedPaths.length === 0
    ? selectedChecks
    : selectedChecks.filter((candidate) =>
      modeRank[candidate.minimumMode] <= modeRank[mode]
    );
  return {
    mode,
    risk: maximumRisk(checksForMode),
    checks: checksForMode,
    reasons: [...new Set(reasons)],
    unmatchedPaths
  };
}

export function selectKpVerificationScope(
  scope: KpVerificationScope,
  mode: KpVerificationMode
): KpVerificationSelection {
  if (scope !== "equation") {
    const exhaustive: never = scope;
    throw new Error(`Unknown verification scope ${String(exhaustive)}.`);
  }
  const selectedChecks = equationScopeChecks[mode];
  return Object.freeze({
    mode,
    risk: maximumRisk(selectedChecks),
    checks: selectedChecks,
    reasons: Object.freeze([
      `The equation ${mode} tier was selected explicitly.`
    ]),
    unmatchedPaths: Object.freeze([])
  });
}

function check(
  id: string,
  command: readonly string[],
  risk: KpVerificationRisk,
  purpose: string,
  minimumMode: Exclude<KpVerificationMode, "release"> = "contract"
): KpVerificationCheck {
  return { id, command, risk, purpose, minimumMode };
}

const modeRank: Readonly<Record<KpVerificationMode, number>> = Object.freeze({
  discovery: 0,
  contract: 1,
  promotion: 2,
  release: 3
});

function normalizePath(path: string): string {
  return path.trim().replaceAll("\\", "/").replace(/^\.\//, "");
}

function maximumRisk(selected: readonly KpVerificationCheck[]): KpVerificationRisk {
  if (selected.some((candidate) => candidate.risk === "high")) return "high";
  if (selected.some((candidate) => candidate.risk === "medium")) return "medium";
  return "low";
}
