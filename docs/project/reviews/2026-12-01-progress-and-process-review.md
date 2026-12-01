# Eight-day progress and process review

Date: 2026-12-01
Mode: assessment and discussion; no implementation or changed execution scope.
Window: November 23–December 1, with the inspected integration branch's changes
concentrated on November 24–28. Product baseline: `446a0970d` on
`feature/20261031-annotation-reader`. Other worktrees were inventoried, not
audited for independent accomplishments. This is an independent source/history
assessment, not a generated Theseus report card or an elapsed-time study.

## Judgment

The strongest progress is a working chain from persistent mathematical source
through editing, linked representations, explanation, export, reuse and return.
There is evidence of accumulation: later outcomes reuse earlier owners and
renderers, and independent development lanes have been integrated successfully.
The user's feeling of greater productivity is consistent with this pattern.
We have no controlled before/after measurement of human effort or engineering
throughput, so a numerical productivity claim would be unjustified.

Keep the authoring-first direction. Refine delivery around one complete user
journey at a time, preserve accepted surfaces, and make ordinary author use the
next source of priorities. The twelve-loop successor is useful as a horizon;
it should not become an obligation to add twelve more features before evaluating
whether the current product is comfortable to use.

## What accumulated

| Period | Delivered capability | Consequence and limit |
|---|---|---|
| Nov 24 | Persistent notebook identities/revisions, direct rich editing, typed fields, nested structure, source editing and native reader integration | Content can be edited and saved through a real workspace. This is a bounded notebook implementation, not a completed general document platform. |
| Nov 25 | Persistent Codex conversation, separate transcript/composer, notes, command registry, floating rows, tag filters, keybinding inventory, modeline/themes and focused editing | A usable authoring environment and shared interaction vocabulary. Broad Vim parity and the multiplexer vision remain later. |
| Nov 25–26 | Editable quadratics, direct WebGL grid/saddle, sections and reversible 3D/2D inspection | Several mathematical representations work with source authority intact. Fraction scrolling experiments were rolled back to the accepted default. |
| Nov 27 | Independently runnable interaction, mathematics and player labs; guarded imports and integrated worktree contributions | Parallel work has been demonstrated at explicit ownership boundaries. These are internal finite APIs, not a published extension SDK. |
| Nov 27 | Matrix columns/geometry, quadratic forms, projection, composition/area, circle/trig, accumulation, saddle sections; seven linked reference hosts | A coherent demonstration collection with multiple views and hosts. Mathematical support remains bounded per family. |
| Nov 27 | Matrix Copy/Derive/Transclude, local publication snapshots, exact return, checked annotation proposals and real response artifacts | Supported explanations can survive the full editing/reuse journey. Cross-family reuse and numerical conversational editing remain unfinished. |
| Nov 28 | Metadata library search and guided matrix insertion | Search before selection; instantiate a fresh source and native views in one undoable transaction. First interaction review remains pending. |

Sources: [notebook](2026-11-24-unified-notebook-surface.md),
[chat](2026-11-25-kp-persistent-chat.md),
[restored fractions](2026-11-26-fraction-default-restored.md),
[independent lanes](2026-11-27-parallel-library-lanes.md),
[collection](2026-11-27-studio-reference-collection.md),
[accepted studio finish](2026-11-27-studio-finish-review.md),
[current insertion candidate](2026-11-28-mathematical-library-insertion.md).
The original twelve outcomes are complete at their bounded finish lines; the
older partial table in the twelve-outcome audit is explicitly historical.

## Technical assessment

Grades describe inspected development capability, not production certification.

| Area | Grade / confidence | Evidence | Main risk | Next useful test |
|---|---|---|---|---|
| Boundaries and reuse | B+ / high | `src/architecture/library-lanes.ts`, transitive negative tests, row session separate from DOM, math runtime separate from documents | Family-specific notebook adapters may multiply; general reuse is not established | Complete the already scoped second insertion caller before extracting more common code |
| Correctness and recovery | B+ / medium | Strict source admission, publication ownership/CAS, source/draft/thread pins, native undo and retained snapshots | Broad browser/lifecycle confidence is narrower than the whole repository | Retain focused invariant tests and promotion-time real-browser integration |
| Performance discipline | B / medium | Bounded caches, lazy family loading, complete consumer measurements retained in reviews | Book-scale load, runtime memory and phone interaction latency lack broad measurements | Measure real authoring/mount workflows before adding speculative optimizations |
| Author experience | B− / medium | Connected editing, discovery, insertion and export paths; still relies on commands and distinct hosts | Too much knowledge of where to start and which host supports what | Observe an ordinary authoring session without code intervention |
| LLM usefulness | C+ / medium | Real accepted prose responses and safe proposal workflow | Trials supplied the mathematical observation; no broad mathematical revision/generation evidence | One finite operand/view revision through the existing approval/undo path |
| Delivery process | B+ / medium | Accepted exemplars reused, recoverable commits, independent lane integration, recorded failures/repairs | UI churn and administrative/context overhead can consume the gain | One user-visible outcome, one review packet and explicit friction measures |

Directly inspected `src/interaction/row-picker-session.ts`,
`src/math-resources/runtime.ts`, `src/fraction-notebook/matrix-reuse-data.ts`,
`matrix-revision-data.ts`, `matrix-insertion.ts`, the player public API and their
representative tests. The matrix runtime uses the existing typed arithmetic and
bounded derived cache; insertion does not create another evaluator. Reuse
distinguishes local view state from published source updates. Matrix Derive
specifically follows the source matrix while keeping a local vector: do not
mistake that for a universal derivation rule.

Last recorded pre-discovery studio measurement: initial notebook JS was 481,343
gzip bytes; complete JS/CSS 656,764. Native fraction reader initial JS remained
124,959 and complete JS/CSS 340,792. These are emitted-file gzip estimates, not
fresh timings or memory measurements. Isolation is working; book-scale performance
is unproved. There is no claim that all infrastructure was newly built this week.

## What seems to be improving the process

1. Finish lines describe an observable action: edit, explain, export, reopen,
   return. That makes it easier to distinguish completed capability from a demo.
2. A representative example is followed by another real consumer. That exposes
   useful shared boundaries and makes subsequent work cheaper to integrate.
3. Human judgment chooses interaction and explanatory quality; deterministic
   checks enforce identities, arithmetic, history and lifecycle behavior.
4. Failed candidates can be reverted without discarding saved content or semantic
   work. The fraction rollback is evidence of that separation.
5. Independent lanes make delegation useful after interfaces and ownership are
   settled. Parallel work is an option, not a requirement for every small task.
6. Bounded actual-model trials retain requests and exports, so transport success
   and instructional quality can be assessed separately.

These are plausible explanations from the work pattern, not measured causal effects.

## Recommended refinements — proposed for discussion

- **Protect the accepted baseline.** Keep layout/scroll experiments in one
  isolated exemplar with one stated hypothesis. After two unsuccessful treatments,
  review the interaction premise before implementing a third. Broader promotion
  still follows acceptance; this is a proposed experiment budget, not a new rule.
- **Use one visible product objective.** Report what can be done now, what is
  awaiting judgment and what comes next. Keep the different twelve-outcome,
  tranche and internal-slice counters out of the primary user summary.
- **Use the existing product before expanding its vocabulary.** Once the current
  insertion review is resolved, finish quadratic insertion and finite matrix chat
  revision. Then author a few deliberate contrasts through ordinary controls,
  recording every occasion that requires repository engineering.
- **Keep verification proportional.** Cheap semantic/history checks during
  discovery; expensive complete-consumer/browser work at promotion boundaries.
  Do not repeat unchanged broad checks merely to accompany bookkeeping.
- **Make administration quieter.** Record decisions and evidence once, with links.
  Older startup notes still carry review labels that can be mistaken for current
  work. A later bounded reconciliation should distinguish provenance from live
  decisions; do not silently declare old visuals accepted.
- **Parallelize stable boundaries.** Separate mathematics, interaction and player
  work after agreement on their interface, while keeping one integrator. Shared
  UI experiments should remain a coherent review surface.
- **Track a small practical scorecard.** Time to first useful authored example;
  interventions requiring code; ability to save/reopen/reuse; and user review
  burden. Later, test whether a learner can handle a new case without our cues.
  Commit counts and passing checks cannot substitute for those outcomes.

The present contract has calendar stop timestamps from November 28–29. Before
future execution, reconcile its remaining time authority explicitly rather than
silently restarting the clock. That is execution bookkeeping, not a reason to
replace its accepted scope or invent another long horizon.

## Recommendation and current position

| Candidate | Authoring value | Reuse/reliability | Risk | Recommendation |
|---|---|---|---|---|
| Review and finish the current find → insert → revise → reuse journey | High, directly addresses current friction | Pressures existing source/history boundaries | Moderate and bounded | First |
| Add eigen/Jacobian and more mathematical families immediately | High eventual expressive value | Useful after the authoring path is easier | More family adapters and simultaneous uncertainties | Keep in the horizon |
| Start a universal UI/schema/MCP framework | Indirect at present | Reuse remains hypothetical | High speculative scope | Defer |

Current focus remains discoverable mathematical authoring. Search is complete;
matrix insertion is implemented and checked but awaiting visual judgment.
Quadratic insertion and finite numerical chat proposals are unimplemented;
an actual numerical response needs its separately scoped turn. No original
first-horizon outcome is reopened. This review is not visual acceptance, a new
run approval, or a direction change. No roadmap or execution record was changed.

For a low-overhead review, open the [reference collection](http://127.0.0.1:8000/experiments/math-reference/)
and compare a familiar example with one fresh matrix variation. Ask where you
hesitate, need a command explained or need code changed. The current
[insertion review](2026-11-28-mathematical-library-insertion.md) gives exact steps.
The collection returned HTTP 200 today; no browser interaction was rerun.

Fresh checks on December 1: `npm run test:math-library` (5),
`npm run test:matrix-reuse` (5), `npm run test:studio-foundations` (38), and
`node --disable-warning=ExperimentalWarning --test tests/library-lanes.test.ts`
(6) all passed. Full types, builds, browser matrices and performance were not
rerun for this discussion. Those claims above are dated retained evidence.
Only this retrospective was added; implementation remains paused for review.
