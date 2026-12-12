# Can KP feel as lightweight as a notebook?

Independent engineering and product assessment, 11 December 2026. Reviewed the integration tree at `5bd93b1e5`, with product code through `446a0970d`. This review leaves the [roadmap](../roadmap.md), [active thread](../threads/co-creative-practice.md) and pending [matrix insertion review](2026-11-28-mathematical-library-insertion.md) unchanged.

## Judgment

Keep the mathematical engine and the existing editors. Make a notebook usable on its own, then let people opt into the workspace. The project earns its complexity when one change teaches something through several linked representations. It costs users attention when they must learn how to operate the workspace before making that change.

- The strongest evidence for the architecture is that a saved matrix can drive an equation, a graph, an explanation and a separate reference card. The card has an executable check against pulling editor or chat code into its dependency tree.
- The clearest release risks are a mismatch between visible edits and what can be saved, and outstanding dependency advisories on the local host.
- The small example plays smoothly in the measured desktop scenario. Startup already includes several optional tools. The new search and insertion work accounts for a small fraction of the total.
- A successful guided test tells us a workflow functions. We still need to see whether someone can discover it without instruction and explain what changed.

Grades reflect fitness for an approachable, local technical notebook. A means routine use has strong evidence, B means usable with gaps, C means an important part of the intended use remains unproven or blocked. Confidence concerns the assessment within this scope.

| Dimension | Grade | Confidence | Evidence and main risk | Next decision |
|---|---|---|---|---|
| Mathematical correctness and reuse | B+ | High for supported examples | Validated resources, stable occurrences, explicit Copy, Derive and Transclude. One mathematical family per notebook limits composition. | Preserve ownership. Let a concrete lesson justify the first mixed-family case. |
| Architecture and maintainability | B | High | Independent interaction, math and player boundaries pass. The notebook entry point coordinates family selection, storage, preview, modes, chat and commands. | Keep commands shared. Give optional features an explicit load and disposal boundary as they change. |
| Save, recovery and portability | C | High | Atomic revision checks and retained previews are valuable. Two reproducible validation mismatches affect ordinary editing at limits. | Make save, export, recovery and close agree about which revision they represent. |
| Local security and dependency hygiene | C | High for inventory, limited for exposure | Local controls exist. Live npm data flags five development packages as high and one runtime package as low. | Patch deliberately, verify the host and keep privileged services optional. |
| Interaction performance | B | Medium | Healthy small playback sample, a Firefox input outlier, whole-document work for each edit. | Measure a busy notebook, slow storage and repeated switches. |
| Startup and delivery | C | High for build, medium for experience | Optional editor code loads early. The named notebook build targets a different host. | Prove a clean launch of the current notebook without the development server or Codex. |
| Discoverability and accessible input | C | Medium | Direct number fields and keyboard focus return work. Hidden controls and modal prose make first use harder to infer. | Observe first use with pointer, keyboard, touch and assistive technology. |
| Verification and release process | B+ | High within scope | Type checks, import boundaries and targeted browser checks pass. A permissive latency threshold and no first-use study leave gaps. | Preserve focused tests and add a few end-to-end acceptance checks tied to user tasks. |

## Protect the author's work first

**Visible text can diverge from saved text.** In a headless ProseMirror probe against the matrix fixture, an edit that made a single plain text run 30,001 characters passed `withinStructureLimits` and failed `fromProse` with “Expected bounded text.” The [editor](../../../src/fraction-notebook/editor.ts) updates its view before the [change handler](../../../src/fraction-notebook/app.ts) converts the document. Conversion failure reports an error and keeps the previous notebook object. Subsequent session recovery and persistent writes for that edit are skipped. Download serializes the previous notebook. The [save and close commands](../../../src/fraction-notebook/commands.ts) rely on the save callback, which checks queued writes and storage errors but does not require successful conversion of the current view.

That makes stale export or an apparently successful save possible. The conversion failure is reproduced. The full browser close/reopen sequence and actual user data loss were not demonstrated. Preserve the distinction between malformed document structure and incomplete mathematical input, which should remain editable and recoverable.

**A valid notebook can reject editing at capacity.** Pad `content/notebooks/matrix-object-exemplar.json` with valid top-level paragraph blocks with fresh IDs. Read the notebook, convert with `toProse`, insert one character in the final paragraph and compare `withinStructureLimits` with `fromProse`. At 199 cells the guard and serializer agree. At 200 the [guard](../../../src/fraction-notebook/structure.ts) counts 201 children including the hidden resource node. It rejects the change even though the [serializer](../../../src/fraction-notebook/schema.ts) omits that node and the [reader](../../../src/fraction-notebook/model.ts) accepts 200 cells. The editor installs the guard as a transaction filter.

Use the same cell accounting in both places. Either reject unsupported edits before they appear with a specific recovery instruction or preserve a recoverable unsaved draft and block misleading success. Test 199/200/201 cells with and without resource metadata, a 30,000/30,001-character boundary, undo, export, save-close, reload, a stale second tab and quota failure. A failed preview alone should never erase an otherwise valid draft.

## Local security

The [chat handler](../../../server/chat/http.ts) checks local hosts, cross-site requests, origin, a process token for JSON writes and a bounded body. The [service](../../../server/chat/service.ts) requests read-only Codex execution. The [development server](../../../scripts/kp-vite-config-helpers.ts) binds to loopback. Keep these protections. A local process with access to sessions and project context has a different trust boundary from a shareable notebook.

Live `npm audit` flagged Vite 8.1.3, devalue 5.9.0, nanoid 3.3.15, PostCSS 8.5.16 and source-map-js 1.2.1 as high at package level. `npm audit --omit=dev` left only KaTeX 0.17.0, low. These are package findings, with multiple advisories per package in some cases. No exploitability or compromise was established.

Prioritize Vite because the working notebook runs there. The [fraction preview middleware](../../../scripts/vite-fraction-notebook.ts) passes a request URL to the HTML transform, one condition described in the [Vite advisory](https://github.com/advisories/GHSA-9jrq-w75r-8gcw). That particular advisory is low and has additional conditions. The [KaTeX advisory](https://github.com/advisories/GHSA-238p-pmpm-9mq7) depends on an existing prototype problem or attacker influence over renderer options. Review the PostCSS pin and KaTeX compatibility separately. npm proposes changes outside the current ranges. Avoid a forced bulk update. Recheck both audits, chat authorization, imports, native math rendering and preview after updates. A public deployment needs its own review.

## How light is it?

Per-file gzip sums in bytes from the production measurement harness, comparing the studio finish at `12de7da5c` with the integration tree using the same toolchain.

| Entry | Static JS before | Static JS now | All JS and CSS before | All JS and CSS now |
|---|---:|---:|---:|---:|
| Notebook | 481,343 | 481,661 | 656,764 | 662,516 |
| Native reader | 124,959 | 124,959 | 340,792 | 340,792 |

The notebook delta is 318 bytes of static JavaScript and 5,752 bytes across all emitted JavaScript and CSS. Static dependencies include CodeMirror, Vim support and chat formatting. Chat editors themselves mount on demand. Startup also awaits dynamic imports for the library and applicable insertion UI, and assigns the preview iframe a URL. The [math preview](../../../src/fraction-notebook/math-preview.ts) guards rendering while inactive. Static size misses some startup work, while complete size includes unused features. Neither number measures transferred bytes, fonts, decompression or memory. The reader serves a different purpose and provides a useful isolation check.

Fresh desktop checks used a 1440 × 1000 viewport on Apple M2 against a warm local Vite server. One fresh browser cache and three reloads per engine give a baseline with limited precision.

| Small quadratic notebook | Chromium | Firefox |
|---|---:|---:|
| First ready observation | 593 ms | 938 ms |
| Three warm reloads, range | 317–472 ms | 800–1,609 ms |
| Numeric input to next animation callback, p95 / max, 60 samples | 16.8 / 19.2 ms | 30 / 138 ms |
| Tangent playback frame interval, p95, 90 samples | 17.4 ms | 17.64 ms |
| Synthetic 5,000-command match, p95 | 2.6 ms | 7 ms |

The callback is a paint opportunity. It does not measure completed paint or durable save. The [browser test](../../../tests/notebook-mathematics.browser.spec.ts) allows 250 ms p95 for input. That catches severe stalls but would miss a noticeable regression. Repeat before resetting thresholds. The Firefox maximum warrants a trace if it recurs.

Each document edit converts and validates the full document, writes session recovery synchronously and queues an IndexedDB write. The 300 ms delay applies to preview. A separate Node 26.9 probe on the matrix fixture padded with 400-character paragraphs timed a one-character transaction, structure check, conversion, JSON encoding and byte count. After 40 warmups, p95 over 200 iterations was 0.15 / 0.47 / 1.58 ms for 10 / 50 / 199 cells. It excludes editor plugins, DOM, math rendering, browser storage and writes. This partial cost alone does not justify rewriting persistence.

Measure actual bytes to first edit, input to visible result, queued save latency and retained memory across repeated open/close cycles, including many visible math views and a real phone. Defer source tooling, chat formatting and the preview if the profile supports it. Protect recovery while doing so. The [named notebook build](../../../config/vite/vite.notebook.config.ts) targets `experiments/notebook`. Verify the current `experiments/fraction-notebook` workflow independently on a clean machine, including what works with local services absent.

## The smallest convincing notebook

A first-time author should see a question, editable inputs, their result, and a nearby way to add text or math. A single action should reveal the explanation. Keep the output tied to the source and make it easy to return to the exact example. Adopt ordinary click-to-type prose for first use. Preserve the current Vim-first setup as a remembered preference. [Normal mode](../../../src/fraction-notebook/vim.ts) currently suppresses ordinary prose input and paste, and the header starts hidden. The numerical fields already demonstrate the more direct interaction.

Keep one document format, history, command registry and set of mathematical renderers. Visible actions can invoke the same commands as M-x. Keep the picker, source, chat and splits available when requested. Pause expansion of generic editor features until an observed authoring task needs them. A separate simplified editor would double the work of keeping history, persistence and identity consistent.

**Try the current candidate.** Open the [local matrix notebook](http://127.0.0.1:8000/experiments/fraction-notebook/?notebook=matrix), press **Ctrl-X Ctrl-X**, run **Search mathematical library**, search **How does a matrix**, choose **Create matrix here**, include **Column explanation** and insert. Change the second vector component from 2 to −2. The result should change from (0, 5) to (4, −3). Check whether the graph and explanation make it clear why the horizontal contributions originally canceled. Undo, redo and reopen. This is an inspection prompt. The exact modified-vector exercise has not been user-tested.

**Then remove the instructions.** Give a new user only the goal of creating that example, explaining the vertical result, changing it and returning to it. Record first successful edit, where help was needed, whether they can predict the change and whether the reopened notebook preserves it. Try ordinary keyboard, pointer, touch and screen reader use. The 390 px form check covers one layout, with no claim about device usability or accessibility conformance.

## Sequence and evidence

1. **First**, address save integrity and dependency updates as independent changes. Keep the matrix interaction review open.
2. **Next**, try that one notebook journey without coaching, measure the complete launch and edit path, then address the observed friction. Keep the current power-user setup available for comparison.
3. **Later**, use a quadratic as the second caller. Revisit mixed families, new editor infrastructure and numerical chat changes when the task calls for them. This ordering is a recommendation. Existing approvals and checkpoints remain in force.

Fresh checks passed for `npm run typecheck`, `npm run check:architecture`, the editor-chat, math-library, matrix-reuse, notebook-mathematics, fraction-notebook and studio-foundations test scripts, and `tests/library-lanes.test.ts` (151 tests across those seven suites). Four focused browser checks passed across Chromium and Firefox, covering the cost scenario and guided matrix insertion, including invalid input, undo/redo, reload and focus return. Production measurement used `npm run measure:notebook-mathematics -- --baseline 12de7da5c6a07398acf365140c063b7926672764`. The dependency audits reported the findings above.

This is a targeted review of the current authoring path. It excludes a full release matrix, penetration testing, a heap soak, a production distribution trial, real mobile hardware, a learner study and new model calls. No product code, dependency versions, execution status or approved direction changed.
