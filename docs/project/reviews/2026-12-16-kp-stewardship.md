# KP stewardship and asset review

## December 18–19 · engineering evidence

### Start here

Run these commands from the original KP checkout. The first changes to the
maintenance candidate. The shared server on port 8000 stays on the separate
product branch. The two commands after the directory change need neither a
browser nor a model. The last prints a fresh document to standard output.

```sh
cd .worktrees/stewardship-20261216
npm run --silent find:math -- "Why does order matter?"
npm run --silent author:notebook -- --example reference.composition
```

Look for `reference.composition`, eight named values, and an ordinary version
3 document with two prose blocks around linked inputs and an explanation.
The [numeric checks](#from-question-to-an-editable-explanation) show what to
change and what should survive a return. The branch is
`feature/20261216-kp-stewardship`. Inspect with `git diff -w 0eac703e8 HEAD`
to suppress indentation from the startup error path.

**Recommendation** — Keep these six examples as the authoring benchmark.
Try a fresh explanation with one change to its inputs and one change to its
question. Record the first time the author needs to touch the renderer,
add a page or ask which document owns a fact. The next infrastructure
experiment should be an isolated build and browser worker. Leave editing
and rapid checks on the laptop.

### Routine verification

From the stewardship checkout, run `npm run check:notebook-authoring` for notebook
objects and `npm run check:imports` for dependency boundaries. The measured
test times were 2.20 s (60 tests) and 1.33 s (22 tests) at the first
notebook authoring checkpoint. These overlap. The first timing used the
existing authoring boundary command due to a duplicate manifest key.
A uniqueness test now inspects the raw JSON syntax before parsing. The impact selector chooses
these for explicitly covered paths at discovery. Mixed unknown changes and
the release path retain the broader checks.

The extractor now uses the same resolver and edge classification for whole
and focused graphs. I compared reachable file sets, references, local edges
and unresolved imports to a full 2,694-source graph. All matched. Timings
below are single observations with a 208 MiB Node old-space cap and one worker.
Rounded maximum RSS comes from macOS `/usr/bin/time -l`.

| Test file | Reachable sources | Time before → after | RSS before → after |
|---|---:|---:|---:|
| library-lanes | 205 | 5.33 → 1.18 s | 174 → 178 MiB |
| math-discovery | 5 | 3.32 → 0.46 s | 155 → 151 MiB |

This saved CPU and time. It did little for peak memory.

### Integration order

1. Retain the four checkouts and seven originals listed below. A fresh
   remote listing found 19 local and 19 origin branches. All 18 feature
   and spike tips matched at the comparison. Local main is ahead, with
   its history also reachable from both backed-up KP development branches.
   Leave main alone.
2. Compare product `e569f06a7` and candidate `20951032b` against their
   common base `a73eb5ab7`. Of the 12 product changes, six files match
   byte for byte. A read-only three-tree comparison flagged two files for
   review, `tests/tooling-configuration.test.ts` and the Vite configuration
   baseline. Keep the resolved-file protections and candidate coverage.
   Regenerate the baseline from the actual integrated configuration after
   inspecting its differences. Retain both the privacy fix and isolated
   chat when reconciling the remaining changes. Check the lockfile and
   KaTeX compatibility independently. Repeat the comparison on current tips
   before any authorized integration.
3. The original matrix test's bare-homepage issue appears in 37 editor
   test openings. The candidate explicitly requests the editor at those
   openings and in descriptor links. This preserves the selection step
   which the separate library host omits. The catalogue-specific artifact
   route stays intact. Both matrix playback cases passed in
   isolated Chromium. No original local edits were moved.

### From question to an editable explanation

Use `npm run --silent find:math -- "Why does order matter?"`, then
`npm run --silent author:notebook -- --example reference.composition`.
The [README](../../../README.md#author-a-math-notebook) explains opening the file
in the candidate. Match by exact library ID for reproducibility. Search ranks
keywords and supplies existing references, requirements and starters.
Thirteen library IDs lead to six notebook starters. Three lead to standalone
references only. No model call or new site is required.

The notebook remains the stored artifact. Each starter supplies numeric
inputs, a question and a return prompt. Readers share a read-only view
lifetime. Evaluators, node views, per-occurrence playback and the selected
family's import remain separate. Editor and reader validate the same
family. Opening a saved document cannot silently replace divergent work.
Keep the exported file for another browser or computer.

The [six edit and return tests](../../../tests/notebook-mathematics-journeys.test.ts)
use actual resource edits, ProseMirror transactions, JSON reload and undo.
The 77-test author check took 2.56 seconds at this checkpoint. All six use
one starter each and no new renderer, page or stylesheet.

| Library ID | Change | Expected observation |
|---|---|---|
| reference.matrix | y from 2 to −2 | The image moves from (0,5) to (4,−3) |
| reference.projection | b to (1,−2), then (0,0) | Zero projection, then undefined direction |
| reference.composition | Set B's upper left entry to zero | Different products, same signed area, collapsing from 2 to 0 |
| reference.quadratic | c from −3 to 1 | Roots −1 and 3 coalesce at 1 |
| math.derivative | c from −4 to 0 | Vertical shift leaves slope 11 at x = 2 |
| math.tangent | Contact from −1 to 2 | Tangent still touches, slope changes from −2 to 4 |

Undo restores the original content and IDs with a new revision. These checks
establish numerical and document behavior. They cannot establish how a
learner experiences the explanation. The browser check covers a separate risk.

### Cost, capacity and a clean verification path

On this machine with 8 GiB physical RAM, macOS reported warning pressure.
Between 15:53:57 and 15:54:51 UTC, 16 KiB page counts from `vm_stat`
increased by 23,969 swap-ins and 19,872 swap-outs, about 375 MiB in and
311 MiB out system-wide. This does not attribute the traffic to KP.
A stale occupancy number alone would be weaker evidence.

Keep author feedback local. The discovery selector combines only compatible
serial Node checks. This cuts the three-way case from 50 requested test files
to 40 distinct files and protects lifecycle hooks. The two-way reader case
ran 90 tests in 3.60 s. The reader's static TypeScript graph including its
selected family changed from 64 to 39 modules for projection, 73 to 49
for composition and 70 to 68 for matrix. The quadratic view now has its own
entry. None of the three other paths eagerly imports that view. A source
count cannot establish a byte or startup improvement.

The complete cost command builds five consumers and type-checks two project
versions. The optional reader comparison builds just that consumer at two
revisions and skips type checking. Its separate report counts the mandatory
selected view, shared dependencies once, full lazy closure and all assets.
Keep the baseline commit available in the clean checkout. Keep type checks
and browser measurements separate.

The production comparison against `812bf79ed` measured the JavaScript needed
for the first usable reading. Each number includes the entry and the chosen
view's static dependencies, counted once. Gzip is estimated per emitted file.

| Reading | Before, bytes | After, bytes | Change |
|---|---:|---:|---:|
| Projection | 172,082 | 151,940 | −20,142 |
| Composition | 174,283 | 155,459 | −18,824 |
| Matrix | 175,014 | 171,143 | −3,871 |
| Quadratic | 166,779 | 167,802 | +1,023 |

The entry alone shrank from 166,779 to 87,862 bytes, which overstates the
benefit because the selected view must load too. All JavaScript and CSS
including lazy paths grew from 248,465 to 249,184 bytes. This is a trade
across readers. These figures cannot predict startup time or memory use.

The same measurements against the start of this round, `0eac703e8`, produced
the same reader numbers. Notebook initial JS went from 194,522 to 194,872
bytes and full JS/CSS from 667,777 to 668,139. The native reader stayed at
124,771 initial and 340,463 full. The fraction notebook compiler project
grew from 734 to 743 files and 209,815 to 211,342 instantiations. The
default pre-math baseline is much older and answers a different question.

A historical Vite load hook missed an import removed during this round.
Filtering today's TypeScript files could also omit old roots. Git and tar
now supply both tools with the same temporary source tree under `tmp/codex`,
using today's installed dependencies. It is removed even on build failure.

For a disposable worker, use a fresh clone of this exact feature tip, with
history through `0eac703e8`. Match the observed Node 26.9.0 and npm 11.19.1.
Use locked dependencies and a clean browser profile. Keep personal drafts,
review storage and model credentials off the worker. Execute in order.

```sh
npm ci
npm run verify:impact -- --mode discovery --path src/fraction-notebook/object-reading.ts --path src/fraction-notebook/storage.ts --run
npm run typecheck:fraction-notebook
npm run typecheck:notebook
npm run measure:notebook-mathematics -- --baseline 0eac703e8cbda719bd44bb4160258e377002ec4e
npm run measure:notebook-mathematics -- --reader-only --baseline 0eac703e8cbda719bd44bb4160258e377002ec4e
npx playwright install chromium
```

Then run the isolated browser checks below. Reserve the complete release
matrix for promotion. Try one disposable worker before introducing a
permanent service. Compare elapsed time including setup and queueing, swap
deltas, failures and costs on the same commits. Browser or build work that
repeatedly stalls local review goes first. No worker or service was purchased.

### Verification and return

The integrated candidate passed 225 checks in 25 test files in 11.52 s with
a single worker and a 244 MiB Node old-space limit. The Theseus verification
record for `task.kp.authoring-day-20261218` contains the exact command.
At that checkpoint, 37 TypeScript files passed focused diagnostics.
The final `npm run typecheck` passed across the app, Node tooling, tests,
Svelte and domains. `npm run check:architecture` passed as well.
Against `0eac703e8`, ignoring reindentation, the net source increase is 128 lines in `src`,
358 in scripts and 525 in tests. No new HTML page or stylesheet. The
shared reader and portability code add maintenance obligations even when a
new example needs only data.

Run `npm run visual:notebook-candidate` from the maintenance checkout. It
uses one Chromium worker on isolated ports 4173 and 4174. Both matrix playback
paths, inline math, delayed startup and the four file imports passed in 23.2 s.
Look for the same imported cell IDs after reload and in the reading pane,
with the default notebook's own IDs intact. No personal chat or live model
was needed.

The first `npm run visual:notebook-isolated -- --max-failures=0` run had
71 passes and ten failures. The rerun passed all 81 in 3.9 minutes. These
suites overlap. Controls now mount only after their command dependencies
are available. The first frame notification can reach the parent immediately.
Vite prebundles editor dependencies to avoid a reload on first use. The
browser still requests chat and source on demand. The checks also use
the current matrix duration, wait for the intended command, keep storage
initialization out of opaque frames and scroll the pane that actually
owns the virtualized code view.

In one Chromium sample, the 95th percentile was 18.3 ms to the next animation
frame after a numeric edit and 16.8 ms between tangent playback frames.
The first is a paint opportunity. Neither is a guarantee on other hardware.
Vite still reported `ResizeObserver loop completed with undelivered notifications`
during fraction work. A similar symptom appears in the
[August review](2026-08-12-pre-expansion-health-baseline.md). The cause
here is unconfirmed. Keep resize and layout stability on the list for
a targeted trace before changing shared timing.

The complete notebook and fraction notebook TypeScript projects, standalone
notebook build, 18 Vite configurations, 299 maintenance cases, 79 authoring
cases, 25 import cases and 27 route, duration and manifest tests passed.
Do not sum the counts. This is candidate evidence. The cross-browser release
matrix, unrelated historical failures and the separate matrix visual decision
remain open.

## December 17–18 trial · handoff

The next approved round superseded the original observation window on
December 18. Product health and API both returned 200 at the eight- and
sixteen-hour checks with the same process IDs. All eight delivery packages
and the integrated review are accounted for below. At this boundary the
candidate passed 269 low-memory tests after isolation changes, the isolated
chat tests, focused type diagnostics, and a clean diff check. The earlier
full notebook typecheck took 3.62 s. The earlier 294-test maintenance run
took 24.35 s. Counts overlap. Browser verification, complete build costs
and release qualification remain open. Most elapsed time went into waiting
on repeated memory warnings. The next round separates these checks from
independent work and keeps the remaining gates visible.

**Start with the [matrix notebook](http://127.0.0.1:8000/experiments/fraction-notebook/?notebook=matrix).**
That address serves the product branch. Check that the original and reused
matrix views still agree after an edit, then undo. The changes below are
split between two checkouts so the live notebook can stay stable during
verification. Earlier snapshots below describe their own dates.

| Where | What changed | What to verify |
|---|---|---|
| Running product, `e569f06a7` | Updated development toolchain, private-file exclusions across previews and labs, same-origin checks on chat reads. The API and notebook returned 200 on loopback. | Product stays on KaTeX 0.17.0 until the candidate passes the remaining compatibility checks. |
| Maintenance candidate, `feature/20261216-kp-stewardship` | Same protections plus KaTeX 0.18.2, portable installs, shared calculations and isolated browser checks. | Run `npm run check:maintenance` and `npm run visual:notebook-isolated` in this checkout. Test one heavy job at a time. |

### Security and compatibility

- The [Vite advisory](https://github.com/advisories/GHSA-p4f5-76q4-ffq7)
  informed the product upgrade to 8.1.7. Only the web process was restarted.
  The resolved file matcher now protects private drafts, recovery, local
  reviews, logs, agent scratch and nested worktrees while retaining Vite's
  exclusions. A same-site request from a different port can no longer
  retrieve a chat snapshot or its process token. Headerless local clients
  can still read it. Keep the service local to a trusted machine.
- The [KaTeX advisory](https://github.com/advisories/GHSA-238p-pmpm-9mq7)
  concerns inherited settings. The candidate patch changed layout class
  names. I updated selectors, preserved structural token signatures and
  regenerated eight outputs through existing authoring commands. After
  normalizing those class names, the library version and content hashes,
  all eight matched the original bytes. Fonts matched directly. Both
  publication checks and 282 renderer, annotation and reference tests
  passed. Browser paint, timing and saved third-party markup require
  separate evidence. No trust permissions were broadened.

### Lightweight authoring

- The maintenance checkout no longer expects a sibling Theseus repository.
  An offline install removed the broken link, `npm ls --depth=0` passed and
  an isolated dry run of `npm ci` resolved 145 packages. Live workflow and
  release validation still require the trusted Theseus CLI on PATH. Reading
  a named contract from disk works independently.
- Projection and composition share calculation lifecycles. Each model still
  validates its own coordinates and supplies its own geometry. Reusing a
  revision during undo cannot retrieve stale geometry. A partial draft can
  still display the last valid result. The matrix runtime retains its
  separate identity rules. Tests keep authoring dependencies out of the
  notebook reader and both mathematical models.
- The notebook's static source graph stays at 52 local TypeScript files
  (286,366 source bytes), the same as `4690fff1d`. Before earlier editor
  deferral at `a90c410ca` it reached 66 (415,451 bytes). These counts follow
  static local imports and re-exports, skipping type-only declarations
  and dynamic imports. They measure source reach. They do not measure
  browser downloads or latency.
- The new isolated checks use the candidate's temporary web and API ports,
  4173 and 4174. The browser server has an empty read-only chat and no
  native transport. Tests needing interaction provide their own mock peer.
  Ordinary shared-preview commands still use the running product.

## What to keep across the four checkouts

Use the **stewardship checkout** for candidate changes and the **product
checkout** for the current live preview. Two security commits on the product
branch share changes with the candidate but have different parents. Reconcile
their contents once, with an integrator. A wholesale reset or a bidirectional
merge would put unrelated work at risk.

| Checkout at the audit | Recovery and disposition |
|---|---|
| Original root · `235583ce6` | Five commits unique against product. Read the two October 30 decisions using `git show 235583ce6:docs/project/decisions/2026-10-30-editor-workbench-host.md` and the sibling file `2026-10-30-native-codex-workbench.md`. Preserve Codex session ownership and the separate editor experiment as context. The proposal and review also differ. Avoid replaying the older roadmap, dashboard or execution queue over current work. |
| Original root · local files | Four handoffs under `docs/project/inbox/` concern Codex strategy, its handoff, authoring format and notebook architecture. The modification to `tests/editor-animation-visuals.browser.spec.ts` selects the matrix-matrix case explicitly. The current routing functions confirm that bare `/` resolves to the catalogue and the proposed URL selects the library host and intended descriptor. Review the actual playback assertions once in an isolated browser before carrying this test change across. |
| July picker · `e2e5c3db1` | Four unique commits. The protocol adapter and conformance suite exist only there. The underlying picker has since changed. Recover with `git show e2e5c3db1:src/editor/animation-picker-protocol.ts` and `git show e2e5c3db1:tests/kp-editor-animation-picker-protocol.test.ts`. Its useful ideas are stable cursor identity on refresh and explicit accept/cancel results. Port these only when a second consumer actually needs that contract. |
| Product · `e569f06a7` | The existing capture edit and WebGL frontier handoff remain under `docs/project/` and `docs/project/inbox/`. Process them as proposals in their original checkout. The preview runs from this branch. |
| Stewardship · `feature/20261216-kp-stewardship` | Candidate development, checks, evidence and this review. Use `npm run git:hygiene` here to refresh status and verify which checkout is active. |

I compared the seven local files with the candidate Git tree by content.
None has an exact committed match. Their original locations and bytes were
preserved. **These seven files have no backup through these commits.** Do
not retire their worktrees. The 21 route and picker checks cover selection
and routing, without establishing visual correctness of the local change.
No additional branches or worktrees were removed in this trial.

## Parallel work and infrastructure · December 17

**Give one integrator ownership of the notebook host.** A feature worker can
develop a model, interaction or player against a small fixture. Give that
worker the library, its test and its own worktree. The integrator owns the
shared app entry, public API changes, commands, package scripts, generated
baselines, progress records and final integration. A second author should
be able to reuse the same explanation from a reader without opening the
editor. That is a practical test of the boundary.

Evidence comes from the last 120 non-merge commits through `4690fff1d`
(November 25 to December 16). To reproduce, use
`git log 4690fff1d --no-merges -120 --format=---%H --name-only` and count
each path or prefix once per commit. These are co-edits. Intentional integration
and broad maintenance also produce co-edits, so they cannot predict conflicts
on their own.

| Changed path | Commits | Also touched src/fraction-notebook |
|---|---:|---:|
| src/reader | 19 | 17 |
| src/editor-chat | 8 | 7 |
| package.json | 37 | 23 |
| src/math-resources | 4 | 3 |
| src/interaction | 2 | 1 |
| src/animation-player | 2 | 0 |

The notebook changed in 51 commits and its app entry in 28. The vision
summary changed in 55. The small library samples support a trial only.
All eight ownership and service tests passed, including checks for hidden
imports and unintended host dependencies. The interaction, math and player
labs have independent ports 8011–8013. They stayed stopped.

**Keep interactive development local.** On this 8 GiB Mac even a serial
maintenance pass reported 948,568,064 bytes maximum resident set size
(`/usr/bin/time -l npm run check:maintenance`, 24.35 s, 294 tests at
`4dcfc63f2`). That statistic is neither simultaneous process-tree memory
nor a browser estimate. Swap use was roughly 7–8 GiB and pressure repeatedly
returned to warning. Keep one heavy verification process at a time. Stop
starting new heavy work when pressure rises.

The first offload experiment worth considering is a disposable clean checkout
running isolated browser and build verification. It needs a supported Node,
locked dependencies and the relevant Playwright browser, with no personal
chat, Codex credentials or local review files. Keep live Theseus validation
on a machine with its trusted CLI. Compare time from commit to a result,
memory pressure, flakiness and setup cost on the same changes for a week.
Consider a persistent host only if repeated setup dominates or a shared
interactive preview becomes necessary. No external compute was provisioned.

## December 17 product security update

The working product now has the development security patch in `ac638a2f2`.
Its lockfile matched the earlier tested patch at `9291bd793`. Vite 8.1.7
started on localhost port 8000. Both the matrix page and API health endpoint
returned HTTP 200. The five existing product tooling tests passed. The
original seven uncommitted items were unchanged. The full npm audit then
reported only KaTeX. Both branches retain their other differences.

## December 17 maintenance handoff (earlier snapshot)

**Use `.worktrees/stewardship-20261216` for the checked changes.** It is a
descendant of the working product at `a73eb5ab7`. The working preview at
port 8000 still serves `.worktrees/kp-product` with its earlier dependencies.
The September checkout you first see at the repository root is a third
revision. There was no merge, restart or deployment.

**My recommendation is to finish one guided notebook journey.** The greatest
leverage comes from being able to point at a mathematical object, change
it, follow the explanation into another context and return to the same
question. A learner should be able to do that without learning the author's
command vocabulary. The next engineering priority is integrating and
checking the patched tools in the product. The next product decision is
whether the matrix example makes cancellation apparent.

### Where things stand

| Place | What it contains | How to use it |
|---|---|---|
| `.worktrees/stewardship-20261216` | The verified maintenance commits on `feature/20261216-kp-stewardship` | Read the [entry guide](../../../README.md), run focused checks here and review against `a73eb5ab7`. |
| `.worktrees/kp-product` | The running product, a modified capture and an untracked WebGL handoff | Preserve the two local changes before integrating. The server cannot show this branch's improvements yet. |
| Original September checkout | Five unique commits, one modified visual test and four untracked handoffs | Preserve workbench decisions and review the test separately. Its many root configuration files are historical. |
| July picker checkout | Four distinct protocol commits | Keep as an independent proof until deciding whether to port the protocol. |

KP went from 16 worktrees to **four**, retaining all 19 local branches.
[Restoration details and full commit IDs](#retired-worker-checkouts) cover
the 12 integrated November checkouts. The two older unattached candidates
and protected branches also remain. The maintained root has 36 tracked
entries, including a README. The old root still has 118. Two apparent stray
HTML files in the maintained root are registered development inputs. Moving
them would break existing links and build declarations. Historical session
material moved unchanged into [the archive](../../superpowers/brainstorm).
Generated sessions and disposable agent tools are ignored.

### Current architecture

| Boundary | Responsibility and evidence | Where to extend |
|---|---|---|
| Discovery | The [library](../../../src/math-discovery/library.ts) and [catalog](../../../src/math-discovery/catalog.ts) describe questions and operations. The [registry](../../../src/editor-commands/registry.ts) resolves live commands against their originating pane. | Add an entry for an existing capability before creating another demo page. |
| Authoring | [ProseMirror](../../../src/fraction-notebook/editor.ts) owns selections and undo. The [model](../../../src/fraction-notebook/model.ts) validates the persistent JSON. IDs survive reordering and reload. The [draft writer](../../../src/fraction-notebook/storage.ts) serializes revisions. The current draft and the last valid preview may differ. | Add typed resources and explicit validation. Keep provisional text editable. |
| Mathematical meaning | [Projection](../../../src/fraction-notebook/projection-runtime.ts) and [composition](../../../src/fraction-notebook/composition-runtime.ts) prepare a source from admitted values. Multiple occurrences can use one calculation. [Matrix bindings](../../../src/fraction-notebook/matrix-reuse-data.ts) distinguish independent copy, a derived result, and another view of a shared source. | Put numerical constraints and interpretation in the family. A new view should not acquire a second source of truth. |
| Choreography and return | [Occurrence playback](../../../src/fraction-notebook/explanation-playback.ts) manages loading, cancellation and positions for projection and composition. Their players still own cues, notation and rendering. Matrix notebook and reference shelf use the same [linked embed](../../../src/experiments/matrix-column-combinations/linked-embed.ts). | Preserve the distinction between a shared source, a particular use of it and where the reader stopped. |
| Optional tools | [Chat](../../../src/editor-chat/launcher.ts) and [JSON source editing](../../../src/fraction-notebook/source-editor.ts) load on demand. The [workspace](../../../src/fraction-notebook/workspace.ts) owns frame scheduling and exit. The local [chat service](../../../server/chat/service.ts) owns sessions. | Keep expensive tools optional. The published reader should stay independent of authoring services. |
| Publication | A [native reader](../../../src/reader/app/exemplar-entry.ts), notebook preview and reference shelf serve different reading situations. [Ownership rules](../../../src/architecture/kp-module-ownership.ts) and executable import checks keep those distinctions visible. | Reuse the existing family renderer across hosts. A new host needs a distinct reading or authoring task. |

### Changes with evidence

| Change | What improved | Verification and limits |
|---|---|---|
| Edits and recovery · `a90c410ca`, `1d83e7c09` | Rejected edits stay out of history. Hidden resources no longer consume the 200-cell allowance. Save and close wait for later queued edits. Opening a recovery copy does not require a successful write. Wrong-document or malformed data stays intact. | Cases cover quota, unavailable storage, foreign IDs, stale ownership and interrupted writes. No automatic conflict resolution. Download JSON before leaving an unsaved conflict. |
| Optional editors · `b8453e4fb`, `0c9f393a1` | Static imports from the notebook entry fell from **66 to 52 local TypeScript modules**. The JSON editor, its Vim implementation and chat Markdown dependencies leave the initial path. Explicitly restored chat still requests its panel. | A syntax-tree scan and launch tests cover retry, late imports and disposal. The count is neither a transfer size nor a timing measurement. |
| Shared playback and exit · `ab31f1113`, `6d022f875` | A stale import cannot resurrect a folded explanation. A synchronous refresh cancels a queued measurement. Cache suspension, hot reload and permanent exit now have distinct behavior under one cleanup owner. | Tested reversals, retries, pane positions, changed values, disposal, and cleanup despite one failing child. Browser timing remains unverified. |
| Styles · `cd5e2250e`, `7f3ebd3fd` | Four pages now share theme imports, document typography and focus rules. Circle, accumulation, composition and projection retain their respective widths and controls. | Against `6d022f875`, stylesheet-only Vite builds preserved 970, 978, 911 and 975 selector declarations respectively, including their order per property. This comparison did not test pixels. There are 169 tracked CSS paths, up from 167. Two shared files replaced repeated ownership. |
| Tools and workflow · `fd08da9d9`, `a414a4f55` | Root HTML inputs and generated-file policy are checked. A single command now covers 17 existing suites without concurrent test workers. Two stale caption edits target the mathematical moment by ID. | **291 tests** across 37 files passed in about 23 seconds on the first serial run. Another 39 verification-selector and release-composition checks passed. The two corrected browser fixtures still require execution. |
| Architecture | Dependency direction and framework-neutral entry points were checked independently. | Both passed across 2,693 TypeScript modules with 10,532 local references out of 10,761. This establishes the declared import boundaries. It cannot establish that every abstraction is useful. |

### Remaining risks

1. **The live product used Vite 8.1.3 before the product security update.** The initial full npm audit reported one critical, four high and one low package finding. The critical [Vite advisory](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) concerns a network-exposed development server. The observed listener was `127.0.0.1:8000`. Keep it local, including through proxies and tunnels. Commit `9291bd793` locks Vite 8.1.7, Rolldown 1.1.8, PostCSS 8.5.35, devalue 5.9.4, nanoid 3.3.20 and source-map-js 1.3.0. On the maintenance checkout both `npm audit` and `npm audit --omit=dev` reported only the low KaTeX finding. All 18 Vite configurations matched in serve and build modes. No compromise or penetration test is implied.
2. **KaTeX 0.17.0 remains flagged.** The [advisory](https://github.com/advisories/GHSA-238p-pmpm-9mq7) describes inherited settings when a prototype or renderer options are compromised. The npm proposal changes the allowed version range. Review the uses of explicit trust in generated math separately from untrusted input, then check native endpoints, annotation identity and layout against the replacement before promotion. Keep chat, authoring and filesystem access out of public builds.
3. **Local tooling has a path assumption.** `file:../theseus` resolves differently under a nested worktree. In this checkout `npm ls theseus --depth=0` reports an invalid local link. The Theseus executable on PATH worked, including `npm run theseus -- workspace validate`. Production dependencies resolved. Settle a supported CLI installation convention before advertising one-command onboarding. No sibling repository was modified.
4. **Browser and release confidence is partial.** System memory pressure stayed elevated. The original interrupted run, thirteen browser failures and outstanding gates are documented [below](#open-verification). Focused tests do not close those failures. No live Codex turn, visual approval, full typecheck or full application build was performed in the consolidation. The effects on first edit, initial bytes, first chat open and retained memory still need measurement.

### The next decision

1. Start in the maintenance checkout. Run `npm run check:maintenance`, then `npm run git:hygiene`. Compare `git diff --stat a73eb5ab7 HEAD`. Keep the existing preview on loopback.
2. When pressure is normal, run one check at a time. Recheck the fraction source and chat cases with isolated test data, then the earlier mathematics and Firefox failures. Run the complete typecheck, deterministic suite and production build separately. Compare against the pre-launch baseline using `npm run measure:notebook-mathematics -- --baseline a90c410caa0395f25b99cb512ed2b47d12d866bc`. Preserve the work in both dirty checkouts before bringing the validated branch into the product and restarting its services.
3. Use the [matrix notebook](http://127.0.0.1:8000/experiments/fraction-notebook/?notebook=matrix) for the open product review. Press **Ctrl-X Ctrl-X**, choose **Search mathematical library**, search **How does a matrix**, then **Create matrix here** with **Column explanation**. At 390 px, can you see both horizontal contributions cancel and explain why the result is `(0, 5)`? Change the second vector component from 2 to −2, predict `(4, −3)`, visit a related explanation and return. If the result disappears beyond the card edge or the learner loses their place, fix that before expanding the catalog.

The next learning test is whether someone recognizes the same relationship in
an unfamiliar example without cues. Compare against the same static worked
steps with identical wording. That gives the project a reason to add or
remove choreography beyond personal preference.

---

## Earlier assessment and provenance

The rest of this review preserves the original audit, follow-up scope and
earlier measurements. The December 17 handoff above supersedes the earlier
recommendations about unfinished maintenance and the live dependency count.

**Recommendation for the next session** — open the [matrix notebook](http://127.0.0.1:8000/experiments/fraction-notebook/?notebook=matrix). Can someone explain why the vector points straight up, change it, leave for another explanation and come back to precisely what they were considering? That one task tests the notebook, the mathematics, attention, reuse and return. Keep the existing visual decision open.

### Original five decisions

1. **Make the product checkout easy to find.** Start in `.worktrees/kp-product`. The September checkout has 118 tracked entries at its top level. The product has 36. Preserve the seven uncommitted items in those checkouts before any reconciliation. The [December 17 cleanup](#retired-worker-checkouts) retained four checkouts.
2. **Make the displayed edit trustworthy.** Close the save and recovery gaps below. Independently refresh the dependency review before sharing the local host. Pause broad feature expansion until a user can edit, export and return reliably.
3. **Finish one ordinary notebook journey.** Show insertion where the author works. Keep the current command registry behind it. Load specialized tools on first use. Keep the result and the terms that explain it together at phone width.
4. **Extract only the repeated parts of authoring.** Share mounting, cancellation, cleanup and return behavior across two existing families. Keep domain validation and choreography local. Use existing reference and notebook hosts for the next explanation.
5. **Test the pedagogical claim.** Compare guided motion against the same worked example with static steps. Look for what the learner independently notices on a new example after leaving and returning. Decide on more animations or adaptive assistance from that evidence.

These are recommendations. The [roadmap](../roadmap.md) and [active thread](../threads/co-creative-practice.md) still own direction. No additional project or backlog was created.

### Follow-up on notebook integrity

The stewardship branch now contains a focused repair for decision 2. It
leaves the product checkout, file format and animation renderers alone.
The [editor](../../../src/fraction-notebook/editor.ts) checks the final
transaction including identity repairs before installing document state
or history. It rejects edits outside the JSON limits with a modeline
message. [Structural checks](../../../src/fraction-notebook/structure.ts)
exclude the hidden resource store. All five notebook cases can edit a
200th cell. A broken animation specification can still be saved and
corrected. A [save request](../../../src/fraction-notebook/storage.ts)
waits for newer queued writes and preserves the latest recovery copy when
a write fails.

Run `npm run test:fraction-notebook` in the stewardship checkout. All 37
tests passed, including [eight new regression cases](../../../tests/fraction-notebook-integrity.test.ts).
Another 48 mathematics and reuse tests passed. Focused TypeScript
diagnostics on the ten changed TypeScript files passed in three batches
using the notebook project options after a combined 208 MB heap trial
failed. Full project typechecking, a release build and browser validation
remain open under elevated memory pressure. The tests simulate storage
failures and delayed writes. They do not establish browser behavior.

Once the candidate checkout is serving port 8000, run
`npm run visual:fraction-notebook -- --grep "rejected text"`. The
[case](../../../tests/fraction-notebook.browser.spec.ts) expects an oversized
title edit to leave the original text intact. A subsequent valid edit must
appear in the downloaded JSON and survive save-close and reopening. The
standing product server still serves the earlier revision.

## What is already reusable

Browser results below are sampled checks on the unchanged product commit `a73eb5ab7`. A successful check establishes a behavior on that route. It cannot certify a whole family, judge motion quality or demonstrate teaching effectiveness.

| Try this | What was observed | Reuse boundary |
|---|---|---|
| [Question index](http://127.0.0.1:8000/experiments/math-reference/) | Seven destinations and a usable index with JavaScript disabled. Eight checks passed across Chromium and Firefox. | [Seven reference entries](../../../src/math-discovery/library.ts) and [nine operation descriptions](../../../src/math-discovery/catalog.ts) point to existing command owners. An index entry need not run a player. |
| [Matrix notebook](http://127.0.0.1:8000/experiments/fraction-notebook/?notebook=matrix) | Search, insertion, fresh identity, column explanation, undo, redo and reload worked. Three non-chat reuse cases passed, including source withdrawal. | Copy owns independent data. Derive shares the matrix with a local vector. Transclude follows the source. A pinned occurrence retains its revision. [Binding checks](../../../src/fraction-notebook/matrix-reuse-data.ts) protect ownership and retained snapshots. |
| [Reference shelf](http://127.0.0.1:8000/experiments/matrix-reference/?geometry=1) | Three cards, independent positions, geometry, export and reopen. Eight checks passed. | The [notebook](../../../src/fraction-notebook/matrix-explanation.ts) and [shelf](../../../src/matrix-reference/geometry-view.ts) both enter [one linked player](../../../src/experiments/matrix-column-combinations/linked-embed.ts). The shelf's geometry and graph re-exports preserve earlier callers. |
| [Projection](http://127.0.0.1:8000/experiments/inner-product-projection/) and [composition](http://127.0.0.1:8000/experiments/composition-area/) | Notebook checks passed 7/7 and 8/8. They exercised linked views, independent positions, invalid drafts, copy/cut and reload. | Each reference and its notebook share a family player. [Projection](../../../src/projection-explanation/player.ts) and [composition](../../../src/composition-explanation/player.ts) retain different mathematics and explanatory cues. |
| [Fraction reading](http://127.0.0.1:8000/experiments/fraction-notebook/?reading=1#beat.cancel-additive) | Centered brackets and reversible scrolling passed six flow and ridge checks. Broader notebook coverage was partial. | The notebook directly imports a manuscript. The [versioned reader](../../../scripts/fractional-reading-page.ts) resolves a registered archive. Preserve the version of the prose with each return link. |
| [Quadratic](http://127.0.0.1:8000/experiments/fraction-notebook/?notebook=quadratic), [circle](http://127.0.0.1:8000/experiments/circle-trig/) and [accumulation](http://127.0.0.1:8000/experiments/polynomial-accumulation/) | Circle and accumulation each passed four checks. The sampled notebook mathematics suite passed 12/14. | Quadratic views and derivatives are editable resources. The other two are reference examples. A working route alone does not make a notebook cell. |
| [Saddle question and return](http://127.0.0.1:8000/experiments/saddle-section-reference/) | Sixteen checks passed across both engines, including two independent copies and camera restoration. The [direct pilot](http://127.0.0.1:8000/experiments/direct-webgl-graph/?example=section) passed 28/32. | The [bounded player](../../../src/animation-player/README.md) has two graphics leases, offscreen pause and a static section fallback. Share the prepared source. Keep camera, location and disposal local to each occurrence. |
| [Code](../../../experiments/code-reasoning/index.html), [mechanics](../../../experiments/mechanics-relations/index.html), [tax](../../../experiments/kinetic-figure/supply-tax-scroll-score/index.html) | Located the entry points in source only. No browser verdict here. | Use these to test whether a question, focus and return can cross domains. Each domain needs its own semantics. |

## Where to simplify

**Keep the current boundaries.** Start with [module ownership](../../../src/architecture/kp-module-ownership.ts) and the [import tests](../../../tests/library-lanes.test.ts). They differentiate audited matrix player files from surrounding experiment pages. A directory move would disguise how much sharing already works. Keep source identity and validation in resources, mathematical preparation in each family, visual emphasis in the authored explanation, and transient state in the occurrence. Editors own selection, history and persistence. A player should be disposable without losing the author's work.

**The clearest duplication is in the notebook adapters.** Compare the projection and composition pairs in [the notebook](../../../src/fraction-notebook/). Strip whitespace at the edges, omit blank lines, replace each family name ignoring case, then count ordered matching lines with Python `SequenceMatcher` and `autojunk=False`. Counts are evidence for review, never proof of equivalence.

| Pair | Matching lines / lines per file | Judgment |
|---|---:|---|
| [View](../../../src/fraction-notebook/projection-view.ts) | 87 / 94 | First extraction candidate. A shared owner can handle a late import, replacement during loading, visibility, subscription and disposal. |
| [Controller](../../../src/fraction-notebook/projection-controller.ts) | 100 / 112 | Preserve command IDs and target validation. First compare focus return and undo boundaries. |
| Runtime / reading | 25 / 26 and 15 / 15 | Share the small plumbing when a change needs both. Keep validation outside it. |
| Clipboard / notebook | 29 / 30 and 8 / 10 | Identity remapping and family exclusion are correctness rules. Preserve explicit typed adapters even if the code looks similar. |

Start with a single test that delays player loading, replaces the occurrence, hides the pane and finally disposes it. No late mount, stale paint or remaining subscriber should survive. Run it against both families. Then extract the view owner. A full plugin framework, shared mathematical supertype and mixed-family migration can wait for an actual authored lesson that needs them.

**Keep discovery light.** A source scan followed line-start static imports and re-exports with exact relative TypeScript paths, excluding explicit type-only declarations and dynamic imports. The library metadata reached two local files including itself. The notebook entry reached 66, including 15 under `editor-chat`. The shelf reached 88, without editor packages in that scan. This is a dependency clue, sensitive to import syntax and independent of payload size. The [December 11 production measurements](2026-12-11-software-health-audit.md) found 481,661 gzip bytes of static JS for the notebook and 124,959 for the reader. Actual savings require a new build measurement. Only that review document changed between the audited tree and this product baseline.

Keep the same editor and commands. Put the first optional load boundary around [chat](../../../src/editor-chat/panel.ts), including its Markdown dependencies. Preserve command availability through a small launcher, handle cancellation before mount and retain per-session drafts. Measure time to first editable text, first chat open and retained memory after repeated closing. Investigate source editing separately. [The entry point](../../../src/fraction-notebook/app.ts) already lazy-loads families, but also coordinates storage, preview, two page-hide handlers and hot reload. A single disposal path would make teardown order testable. The duplicate registry disposal is a maintenance signal. No leak was demonstrated.

## Protect the promise of return

1. **Return to my actual work.** The [transaction guard](../../../src/fraction-notebook/structure.ts) counts all top-level children, including hidden metadata. The [reader](../../../src/fraction-notebook/model.ts) allows 200 cells. The [previous audit](2026-12-11-software-health-audit.md) reproduced a valid notebook refusing an edit at 200 and an accepted 30,001-character text run failing conversion. This pass verified that the affected code is unchanged. [Atomic revision checks](../../../src/fraction-notebook/storage.ts) protect writes after conversion. They cannot save an edit that never reached them. A user could download an older revision. Actual data loss was not established. Require the displayed revision to be recoverable or explicitly marked unsaved before save, close or export can claim success. Exercise 199/200/201 cells, 30,000/30,001 characters, incomplete mathematical drafts, stale tabs, undo, quota failure and reopen.
2. **Return to the same idea.** A link needs the source and version, the occurrence, the relevant beat or question, and the host's return position. Keep the user's live path separate from historical snapshots. When a dependency is withdrawn, retain the last known source and say why. The saddle and matrix cases demonstrate pieces of this. A general cross-domain return system remains unproven.
3. **Return safely from assistance.** The [object protocol](../../../src/fraction-notebook/object-protocol.ts) already bounds source size, restricts browser origins, names a revision and allows preview and cancellation. It describes a fraction object. Treat it as a precedent for the next host, with no implied filesystem or agent access. Keep the [local chat handler](../../../server/chat/http.ts) and [execution service](../../../server/chat/service.ts) outside published readers. The lockfile has not changed since the December 11 advisory review. Recheck the registry and host exposure before a release. At the time of the original review a fresh audit was still pending. See [remaining risks](#remaining-risks) for the subsequent results.
4. **Return without a reminder.** Give a reader the cancellation case. Ask them to predict the effect of changing the second vector component from 2 to −2. The expected move is (0, 5) to (4, −3). Have them investigate reinforcement elsewhere and return. Then use a fresh example without cues. Record which terms they point to, the prediction, whether they recover their place and what help they need. Compare with static worked steps with the same words. Alternate presentation order and examples. This would test transfer, navigation and the value of motion separately. The current checks establish none of those learning outcomes.

For the human inspection, open the matrix notebook, press **Ctrl-X Ctrl-X**, run **Search mathematical library**, search **How does a matrix**, choose **Create matrix here** and include **Column explanation**. Inspect at desktop and 390 px. The [stage](../../../src/experiments/matrix-column-combinations/style.css) has a 500 px minimum width and [the embed](../../../src/experiments/matrix-column-combinations/embed.css) scrolls horizontally. At phone width the result can lie beyond the card edge. Judge whether the explanation and outcome can be read together. In [reuse](../../../src/fraction-notebook/matrix-reuse.ts), Copy still presents the update policy although it creates no binding. Only offer that choice where it has an effect.

## What the file count means

At `a73eb5ab7`, `git ls-tree -r --name-only` returned 13,993 tracked paths. Of these 6,632 were Theseus records, 1,208 were under `docs/project`, 2,907 under `src` and 2,379 under `tests`. There were 813 npm scripts, 82 HTML paths, 43 under `experiments`, and 167 CSS files. These counts include test, archival and development material. They say little about what a reader downloads.

Of 164 CSS files under `src`, 38 were in experiments and 20 in the notebook. After removing comments, a search for hex-like tokens (`#[0-9a-fA-F]{3,8}\b`) found 1,332 occurrences in 61 files. Three owners accounted for 561 of those hits, namely [the original styles](../../../src/styles.css), [focus-card runtime](../../../src/rendering/focus-card-runtime.css) and [demand shift](../../../src/tutorial/economics-demand-shift/economics-demand-shift-theme.css). The scan can include selectors and misses other color syntaxes. It measures where to inspect first. It cannot tell how many colors a reader sees.

Use the [palette](../../../src/ui-theme/palette.css) for names, [document tokens](../../../src/ui-theme/document-tokens.css) for scale and spacing, and local aliases for roles such as emphasis, retained context and source identity. The [matrix shelf](../../../src/matrix-reference/style.css) declares its own paper and ink. The [notebook](../../../src/fraction-notebook/theme.css) maps theme roles separately. Compare those two in light, dark and enlarged text before consolidating values. A scoped player must inherit the host theme without taking over the document. Preserve intentional contrast and geometry. Add a specialized route only when it exercises a host requirement an existing notebook, reference card or reader cannot demonstrate.

For orientation, continue using `npm run project:orientation`, the roadmap and the current Theseus contract. At a handoff, surface the larger purpose, one active example, what changed, the evidence and where to return. Keep speculative ideas in capture. Promote them to commitments only when a review chooses one. This gives a chat summary and a future dashboard the same sources.

## Git reconciliation without losing history

The read-only inventory found 15 KP worktrees before this run, 16 with the isolated audit. At intake after setup there were 19 local branches and 18 on origin. Remote tips were checked live. Recheck at retirement time because ownership, ignored data and backups can change.

| Group | Evidence | Decision to make later |
|---|---|---|
| Root `235583ce6` and product `a73eb5ab7` | 5 root-only commits, 168 product-only. Root-only material includes two decision documents, acceptance history and dashboard changes. Root also has a modified browser test and four untracked handoffs. Product has a local capture edit and inbox document. | Review the two decisions and independently validate the root test's direct host selection. Preserve private state separately. Keep the product checkout as the working entry. |
| Three November library and six studio worktrees | 15 patch-equivalent commits on product across nine worktrees. | Confirm owners have finished and inspect ignored folders before retiring any checkout. |
| Three matrix explanation worktrees | All ten affected files matched combined commit `6a5c1eae0`. Patch IDs alone would miss this integration. | Start with math and playback, which had no ignored files at inspection. Recheck commands separately. |
| July picker `e2e5c3db1` | Four distinct commits. The adapter and conformance test are absent from product. | Decide whether to keep as a historical proof or reuse its protocol. |
| Two unattached ancestor branches | Product mount `a4978530b` and anchored algebra `62f82746b` are contained in product. | Confirm owner release and fresh backup. Keep protected main and the two nested non-KP worktrees untouched. |

In the initial read-only review no worktree was removed, no existing checkout was switched and no branch was merged. The detailed sibling census and screenshots stay local. Their useful lesson for KP is to keep separate repositories interoperating through narrow, revisioned messages. Adjacent project names and shared ancestry do not establish a combined implementation.

## Changes and verification

- **Git and parallelism** · `bf3dc492b` replaces pairwise backup queries with Git's containment filter once per distinct tip. For 19 branches, branch and worktree records compared identically. One local wall-clock sample was 12.285 s before and 2.691 s after under changing load. This is directional evidence. Seven Git fixture tests passed, including a descendant on trusted origin, a symbolic alias and another remote. Live confirmation is still required before retirement.
- **Configuration** · `0ee0a612a` moves 16 suites off an unrelated matrix config. That suite also uses the shared [local review helper](../../../config/playwright/local-review.ts). Four reference builds now share [output accounting](../../../config/vite/reference-build.ts) and participate in the existing serve/build checks. The four missing declarations were captured before moving them. Existing expected entries were preserved. `npm run check:tooling-configs` passed with 87 Playwright configurations, 218 resolved projects, 18 Vite configurations and 25 TypeScript projects parsed. A final adjustment omitted the managed server property entirely for local reviews. Playwright discovery passed again. A separate focused TypeScript check passed on the 23 configuration files and three tooling and Git source/test files with strict optional properties and library declaration checking skipped. The compiler reported 133,162 K. Application type coverage still requires a separate run.
- **Styles** · `cd5e2250e` extracts the identical circle and accumulation imports and document rules into [one stylesheet](../../../src/experiments/math-reference-page.css). Run `npm run build:circle-trig`, `npm run build:polynomial-accumulation`, `npm run build:composition-area` and `npm run build:inner-product-projection` separately. All 256 emitted files matched their original paths and SHA-256 digests. This preserves the output of those builds. No general visual migration was attempted.

### Source budget amendment

The targeted [equation convergence test](../../../tests/canonical-equation-renderer-convergence.test.ts) reproduced an aggregate overrun of 579 bytes. Compare [the previous accounting](2026-10-29-algebra-api-retirement.md) with `87bad97f1`. Batching native paint measurement added 566 bytes to the material layer (20,753 to 21,319) and 1,449 to paint geometry (14,648 to 16,097). The old single-subtree path still has live consumers. The batched path groups leaf probes across owners and retains separate compound measurements. Combining those paths changes how the renderer measures paint and would need browser verification.

| Source set | Modules | Previous bytes | Current bytes | Ceiling after review |
|---|---:|---:|---:|---:|
| Core | 4 | 147,146 | 147,146 | 150,000 |
| Scene planner | 20 | 322,694 | 322,694 | 330,000 |
| Renderer support | 9 | 103,724 | 105,739 | 106,000 |
| Aggregate | 33 | 573,564 | 575,579 | 576,000 |

Under the [budget repair policy](../decisions/2026-09-10-engineering-budget-repair-autonomy.md), raise only the [aggregate source limit and its validator](../../../src/architecture/canonical-equation-renderer-convergence.ts) from 575,000 to 576,000, the next whole thousand, leaving 421 bytes. This accepts a measured source cost. The overlapping 15 direct dependencies remain separately measured at 185,392 of 295,000 bytes. No file left the count. Renderer behavior, module ceilings, route payload and other partitions are unchanged. All 11 targeted convergence tests passed after the policy correction.

### Open verification

The broad test run and typecheck overlapped browser verification and made the 8 GB machine sluggish. The test run was interrupted with 2,526 passes, four failures and 1,295 cancellations. The source overrun above was independently reproduced and resolved. The other failures remain unclassified. The full typecheck and full application build are unverified. A later trial with a manually imposed 80 MB JavaScript heap passed all seven Git fixtures but exhausted the heap when a separate tooling test loaded Vite. The ordinary tooling check had already passed. Avoid that artificial cap.

The browser inventory also reported six failed fraction notebook cases out of 24, two failed mathematics cases out of 14, four direct WebGL Firefox timeouts, one detached algebra screenshot target and an interrupted fraction-chain run. Two fraction tests replace obsolete text. The cursor test expected A but observed W. The matrix explanation expected one element and found none. The quadratic case could not find the availability indicator. Investigate source identity before changing fixtures. Other failures require a quiet, single-worker rerun. Timing under pressure cannot establish a browser regression. No release or visual approval is implied.

Future checks on this Mac should follow the [parallel workflow](../../../.agents/skills/kp-parallel-development/SKILL.md). Share a single slot for expensive commands across checkouts. Avoid overlapping broad checks with interactive review. One observation of the 21-day-old Vite process showed about 3.9 GB, mostly compressed. To investigate retention, compare the same small route sequence against a fresh isolated preview, sample before and after idle, and repeat before attributing growth to a leak. Preserve the existing server.

## Scope and ownership

Approved December 16, 2026. Assess what authors can reuse, where maintaining
it costs more than necessary, and how to resume from a dependable checkout.
The goal is a simple notebook for composing explanations that help people
notice relationships, follow a detour and recover context. The product
baseline is `a73eb5ab7ca8b39e664d0633a9b4ac680216baa0` in
`.worktrees/kp-product`. The [authoring milestone](../roadmap.md) retains
its existing human checkpoint. This independent investigation does not
advance or reopen that work.

The coordinator owns integration, maintenance, this report and the sole
Theseus writer in `.worktrees/stewardship-20261216` on
`feature/20261216-kp-stewardship`. Read-only threads return evidence to
the coordinator. The ecosystem survey uses sibling project metadata and
documentation, the Git review inspects existing checkouts, and the executable
inventory uses the unchanged product host on loopback port 8000 with
isolated test contexts. Private project details stay in the local handoff.
No shared dependency directories, live model calls, publication, branch
retirement, merges, checkout changes in existing trees or sibling edits.

## Approved outcomes and boundaries

- **Inventory.** Establish the checkout and backup evidence before recommending
  Git changes. Compare the earlier ecosystem records with present project
  metadata. Preserve uncertain lineage and dirty or unique work. Check current
  references, branch ancestry and local condition. Read-only and independent
  of design approval.
- **Maintenance.** Reduce observed KP housekeeping costs where behavior can
  be tested directly. Prefer existing shared configuration, command and
  ownership checks. Inspect impact, run affected checks and types, and keep
  each verified cleanup independently reversible. Report competing designs
  or risky dependency transitions for review. Preserve old artifacts and
  accepted interfaces.
- **Synthesis.** Trace the technical and intellectual assets through real
  consumers, a representative browser sample and source evidence. Distinguish
  implementation, actual reuse, editable surfaces and untested aspirations.
  Reconcile the baseline with the maintenance diff. Deliver one ranked
  recommendation summary, inspection links and decision points. Validate
  Theseus and the final diff. Reports can be reverted independently.

Independent investigations can proceed together while the coordinator
integrates the results in order. Park unresolved decisions locally with
evidence. No additional outcomes to fill time. Stop at completion, user
pause, hard blocker or 06:56 UTC on December 17, 2026. Reserve the last
45 minutes for verification and handoff. Normal verified branch backups
at coherent checkpoints and at least hourly during work.

## Overnight follow-up to the review

The approved December 16 follow-up starts at `a90c410ca`. Through 05:30
Pacific on December 17, reserve the final 45 minutes for validation and
backup. Finish early if the eligible work runs out. Use the stewardship
checkout, one process at a time, with no broad checks or browsers under
memory pressure. Preserve the product server and the open matrix review.

In order of benefit, the authorized outcomes are the following.

- **chat** · Keep a lightweight launcher and load the existing chat panel on first use or restored intent. Check single mounting, retry, focus restoration, dismissal and static imports. Keep session services and layout unchanged.
- **source** · Keep JSON editing available without making every reader load CodeMirror. Check editing, delayed opening, command routing, close and disposal. Preserve the ProseMirror draft and native history.
- **players** · Consolidate repeated lifecycle work for projection and composition. Test replacement, hidden views, reverse updates, resume, failures and teardown. Keep preparation, renderers and cues in their current families.
- **recovery** · Test recovery with unavailable storage, conflicting or damaged snapshots and interrupted writes. Fix demonstrated risks without migrating stored formats or resolving conflicts for the author.
- **verification** · Refresh dependency and verification evidence, reconcile stale checks where the correct owner is established and identify remaining release gates. No dependency upgrade without verification.

Each package is independently reversible in Git and requires focused evidence.
If a package is blocked, record its resumption condition and continue with
the independent ones. Recheck the combined import boundary after chat and
source. Additional production measurements and browser verification depend
on normal memory pressure and isolated fixtures. Keep all visual changes,
merges, branch retirement, live agent turns and changes to other projects out
of scope. Theseus owns progress. The earlier audit is the baseline.

## Approved continuation · December 17

The first five outcomes concluded at `82aa3eb95`. The overnight expansion uses
the same time and resource limits and covers the following independent changes.

- Recheck all worktrees against live remote backups, inspect ignored files,
  integration and open resources, and remove only confirmed redundant worker
  checkouts. Preserve branches, the active preview, all private and unique
  work, and the original and product working directories.
- Recheck development dependencies with targeted patches, verify the tools
  and report remaining advisories. Preserve rendering versions pending proof.
- Consolidate root clutter in the maintained checkout, preserving existing
  routes and commands. Keep generated material separate from source.
- Consolidate notebook teardown, cancellation and import boundaries, retaining
  independent family renderers. Verify idempotence, navigation and stale work.
- Share demonstrably equivalent styles, with checks on existing consumers.
- Make focused architecture, performance and regression checks runnable
  sequentially on a constrained machine. Retain all promotion requirements.
- Verify the integrated checkout and provide a concise entry point, maintenance
  report, current architecture, open vulnerabilities and next decisions.

Use one reversible checkpoint per package. Worktree retirement is reversible
from retained refs. No merges, branch deletion, history rewrites, deployment,
changes to sibling projects or unreviewed changes to appearance. Any ambiguous
work stays in place. Evidence and exclusions belong in this review.

### Retired worker checkouts

On December 17 the KP checkout count fell from **16 to 4**. All 19 local
branches remain. The September root, July picker, working product and this
maintenance checkout remain separate. The intake inventory above is historical.
The November work was incorporated through `a73eb5ab7`. The twelve finished
worker directories were clean, unlocked and unused. Their tips matched live
same-name origin branches after refresh. Nine had equivalent patches per
`git cherry`. For the three combined changes, all ten touched paths matched
`6a5c1eae0`. For each populated dependency directory, the files differing
from the pre-upgrade maintenance install were generated Vite cache files.
Other ignored outputs were lab builds, lab caches and a passing test status.
Ordinary `git worktree remove` succeeded without force. Recheck with
`git worktree list` and `npm run git:hygiene`.

Each checkout name below is the suffix of `feature/20261127-`. Recreate a
working copy from an existing branch with, for example,
`git worktree add .worktrees/studio-discovery feature/20261127-studio-discovery`
from the original repository root. Reinstall local dependencies as needed.

| Retained branch suffix | Verified commit |
|---|---|
| interaction-lane | `7e538c18fbc0d62b69b1ed8de061f4f9ff253a95` |
| mathematics-lane | `c59587d6d7e22600dccf6e7958c0c424379a807f` |
| matrix-explain-commands | `7bf5d63b04ef7f9b6f716b51c14366c9ea4feeea` |
| matrix-explain-math | `33376f17907ce8367fc19432c2f82cfdfad30843` |
| matrix-explain-playback | `d28fd77837457a8086e4bb17e91c775fbe4c93e3` |
| player-lane | `c21c006a8d44a0b1101cdb80dbcd3d18c59eee10` |
| studio-discovery | `b35c1891b81f3e191a9df84094a64ca70695d487` |
| studio-geometry | `89757721b075d286227bfb41cf6bb2688b63f426` |
| studio-matrix-occurrences | `49a2fdfa782da22e60a29512276d2e133f390bdd` |
| studio-matrix-reuse | `9d81653f555a104375959b44eea179e372b7512d` |
| studio-quadratic-forms | `ed9bb2cfbb0dc409ea42173a42e4e6c1fe4f7a04` |
| studio-revision | `7f183f997f54d9f6bd13c36fd5485108afc79fd6` |

## December 17–18 · one-day consolidation trial

Authorized from 22:13 UTC December 17 until 22:13 UTC December 18. Reserve
the final hour for verification and handoff. Theseus owns execution. Keep
the current matrix review open, use one local job at a time and avoid heavy
builds, full checks and browsers when memory pressure is elevated. No merges,
remote hosting, purchases, external messages, live model calls, new product
features, visual redesigns or changes to other projects.

The organizing principle remains the time to a useful new explanation. A
notebook can be authored and published independently. Extract reusable material
when real callers demonstrate the need. Compose notebooks into larger guided
journeys. Preserve authored questions and intended returns when adapting to
the learner. Narrative structure can be progressively enriched as an author
finds value in it. This is a design bookmark, with no new schema implied.

- **host** · In the active product apply only the verified development security
  update. Preserve dirty files and services. Check exact installed versions,
  advisories, local listener and HTTP behavior. Checkpoint the product separately.
- **math** · Evaluate patched KaTeX against existing notation, annotation, font
  and trust requirements. Test reversible changes independently. Record any
  outstanding compositor or visual gate before promotion.
- **private** · Review local preview, file and chat boundaries. Harden confirmed
  gaps with focused positive and negative tests. Keep local behavior intact.
- **portable** · Investigate the broken sibling CLI dependency, remove unnecessary
  machine assumptions and verify nested-checkout installation and CLI behavior.
- **reuse** · Trace existing notebook and publication dependencies. Consolidate
  demonstrated duplicates and guard against introducing editor code in readers.
- **cost** · Measure import and check costs. Profile browser and build workloads
  only when safe. Preserve all release gates and distinguish estimates from data.
- **parallel** · Use repository history, independent lab contracts and observed
  memory pressure to evaluate parallel ownership and local versus remote compute.
- **preserve** · Classify unique work and redundant files. Protect the seven local
  items, document exact reconciliations and leave ambiguous work in place.
- **report** · Recheck the integrated candidate, update this review and return
  a concise decision packet at the deadline.

Each independent package is eligible even when an earlier one is blocked.
Continue across completed packages. A tested change or a bounded investigation
with a concrete disposition is the unit of rollback. Revisit resource-limited
checks if conditions improve. Leave unsafe changes and unverified releases
parked. Keep branch backups current and recover from the named contract.

## December 18–19 · authoring acceleration round

The user approved the ambitious portfolio on December 18. The 24-hour window
ends December 19 at 15:28 UTC. Reserve the last hour for closeout. Use the
existing stewardship branch, with one owner for integration and one heavy job
at a time. Aim for several independent authoring workflows, measuring how
many can use existing objects without a new renderer, route or stylesheet.
The current matrix notebook on port 8000 remains the reference for human review.
The candidate has its own isolated checks. No new visual language, branch
merges, destructive cleanup, paid calls, deployment or platform migration.

On December 18 the user lifted the memory hold while away. Run the
resource-intensive checks serially. Keep the release boundary unchanged.

The following are ranked by leverage for the next author. Earlier measurements
show repeated scans, shared-file collisions and expensive broad verification.
Address those constraints first. Work on independent packages while awaiting
any local gate. The discovery and journey proofs use the source inventory.
Verification must cover changed contracts with focused tests and applicable
types. Compare both callers of a shared mechanism. Every package has its
own recoverable checkpoint, including tests or an evidence-backed disposition.
Record costs, checks, and pending decisions in Theseus. Keep broad release
gates intact. Park resource-limited browser work, including any change that
requires it for promotion. Use remaining capacity for approved independent
outcomes, then hand off even if capacity remains.

- **graph** · Verify library and discovery imports from their actual entry points. Replace repeated parsing with reachable import checks. Compare all reference types, missing imports and cycles against full scans. Measure elapsed and peak memory on the same test paths.
- **checks** · Make frequent checks inexpensive without losing release coverage. Use actual missed paths to improve verification selection. Establish a small named command for safe author feedback, separate expensive integration, test mixed and unknown changes.
- **git** · Reconcile both candidate histories and verify recoverability. Verify live branch tips, classify overlapping files and test the matrix route assumption. Keep unique drafts and branch histories. Give the integrator an exact reconciliation order.
- **author** · Measure the effort to customize existing explanations. Trace existing authoring examples from source to host, reader and derived output. Establish representative source-only variations using existing inputs. Preserve IDs, reuse and saved inputs.
- **libraries** · Simplify shared notebook and playback boundaries. Consolidate repeated ownership or lifecycle code only for demonstrated callers. Prove independent imports, correct invalidation, context return and clean disposal.
- **render** · Consolidate rendering or presentation with identical output. Trace presentation duplication across at least two readers or views. Keep semantic IDs, compiled output and existing styles. Require equivalence or retain the existing implementation.
- **discover** · Make approved exemplars actionable from the existing library. Expose a compact verified route from a human question to an existing exemplar, its editable inputs and tests for LLM and human authors. Report unsupported cases explicitly.
- **journeys** · Demonstrate reuse across five different author tasks. Exercise related math objects and content variants through the real notebook or publication contracts. Count authored changes versus renderer work. Include a negative and a return case.
- **capacity** · Choose local or remote verification from measured costs. Profile dominant check costs, reduce repeated work, specify a reproducible clean-run path and evidence-based offload criteria. Keep independent changes separately reviewable.
- **browser** · Verify compatibility of the changed paths on an isolated host. Run targeted browser canaries on the candidate for changed routes and KaTeX when pressure permits. Keep unresolved browser evidence open. No release inference.
- **handoff** · Verify integration and give the author a recovery point. Check the combined candidate with serial tests and type checks within capacity, record outstanding gates and evidence, back up and update the review.
