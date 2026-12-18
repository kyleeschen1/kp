# Can a learner come back to a better question?

**December 18 · proposal for an away run, awaiting approval.** Start from
`1fca1e535` in the stewardship checkout. This proposal changes no active
commitment. After approval, use one new, explicitly named Theseus contract
for execution and evidence. Leave the deferred matrix insertion review and
older contracts intact. The global planner still points to an older blocked
contract. Do not treat it as authority for this work.

## What should be possible by the end

An author assembles a short explanation from existing notebooks. A learner
predicts an outcome, inspects the relevant part, follows an optional question
and closes the browser. Tomorrow the learner can recover the question, the
original evidence and their own answer, then try a case that changes the
interpretation. An author can replace an example without rewriting the guide
or changing what an earlier learner actually saw.

The [last round](2026-12-16-kp-stewardship.md) gave us six starters across
four notebook families. The [October argument](2026-10-23-connected-matrix-argument.md)
already connects column combinations and lost information through a local
host with session-only inspection progress. The [section return](2026-11-27-section-context-return.md)
already survives reload for one domain. Start by replaying both. Reuse
working behavior and measure the remaining author effort. A second guide
built entirely from content is the decisive engineering test.

### One question across two guides

**When the answer is zero, what has disappeared?**

1. In the existing matrix example, columns (2, 1) and (−1, 2) with weights
   (1, 2) produce (0, 5). Ask which contributions cancel. Ask whether we
   can recover the input. The determinant is 5. A zero coordinate in this
   output alone does not imply lost information.
2. Project (1, 2) and (−1, 2) onto the vertical axis. Both land at (0, 2).
   Ask for two different inputs with a shared image. Inspect the discarded
   component. Return to the first map and try the same two inputs.
3. Compare a shear and a stretch in opposite orders. Equal signed area
   factors can conceal very different maps. Replace the stretch with a
   collapse. Revisit the original prediction with the evidence in view.

**Can a journey end where it began while something changed throughout?**
Start from x² on [−1, 1]. Inspect the slopes at both ends and at zero.
Follow the signed accumulation reference for x on that interval. Explicitly
account for the factor of two in the derivative 2x. Net change is zero,
total variation is two. Reverse direction, then move one endpoint. Return
to the matrix example and say exactly what is cancelling in each case.
Never imply the existing accumulation preset for x plots 2x.

These are editable drafts. A human decides whether the sequence directs
attention well and whether the return actually improves the question.
Automation can check the mathematics, navigation and preservation.

## Architecture and review boundary

The canonical authoring artifact is an ordinary v3 notebook per family,
starting at [the matrix source](../../../src/fraction-notebook/matrix-source.ts).
Keep [the family check](../../../src/fraction-notebook/math-document.ts).
The guide owns ordering, prompts, references and optional paths. First test
the existing article, argument and publication contracts against these needs.
Extend the smallest compatible owner. Permit a narrow external list of
references only for demonstrated gaps. Do not create a second notebook format.

Use the existing fraction notebook host at
`/experiments/fraction-notebook/?notebook=matrix`, its
[reading entry](../../../src/fraction-notebook/math-preview.ts), and the
[reference collection](../../../experiments/math-reference/index.html).
The notebook resource evaluators own mathematical truth. Native KaTeX,
column, Graph2D, projection and composition players retain paint and time.
Author by stable semantic target and checkpoint. Preserve accepted typography,
motion, scrolling, keyboard behavior, themes, storage, undo and source IDs.
No new demo page, global CSS, editor framework or generic graph engine.

The only new interaction candidate is the first matrix prediction, detour
and return, opt-in on the existing host. Test unchanged defaults and make
its entry and bindings removable together. Use the existing visual language.
If a treatment is missing, record a typed repair gap. Review that one
candidate before extending new interaction or attention behavior to another
caller. Other guides can be authored, checked and opened in existing views
without that decision. No default rollout during this run.

## Proposed work and dependencies

Success means the second guide and the held-out explanation each require
zero changes to hosts, renderers, CSS or application code. Count new content
files, time to first usable preview, manual repairs, and any claims the
system could not verify. A needed engine change is useful evidence and a
miss against that target. Preserve the first result when repeating a trial.

All rows are intended work, including the second guide, advanced mathematics
and integration. Continue after the first successful guide. Choose the
highest eligible row, park a local decision with its dependencies and continue
independent work. Each row is independently reversible with its checks and
evidence. F means focused invariants, S adds affected types and integration,
B adds representative browsers, builds or repository gates as specified.

| ID | Outcome and decisive evidence | Depends on | Risk / checks |
|---|---|---|---|
| 01 Baseline | Replay the two earlier exemplars and author one fresh variation. Record steps, elapsed time, files touched, source duplication and exactly where authoring requires code. | — | Low · F |
| 02 Address | Resolve a notebook, revision, occurrence and meaningful member such as a column. Reorder, duplicate, delete and reopen. Missing or changed targets must never silently select a neighbor. | 01 | High · S |
| 03 Compose | Assemble the first guide from checked references. Reject missing sources, conflicting revisions, unsupported views and unbounded recursion with a specific next action. Keep an ordinary linear reading usable without opening a detour. | 02 | High · S |
| 04 Return | Exercise the first opt-in interaction. Recover question, selected member, source revision, prediction and supported player checkpoint through reload, Back and interrupted navigation. Keep the main reading position independent. | 03 | High · S plus one Chromium smoke and human checkpoint |
| 05 Transfer | Open a pinned local export in a fresh browser profile without the author's database. Check conflicts, corrupt files and interrupted import. Exclude personal chat, attempts and private drafts. | 03 | High · B |
| 06 Reuse | Exercise matrix copy, derivation and transclusion. Add a bounded quadratic-to-derivative dependency in a second notebook. Test live and pinned updates, withdrawal, undo, and preservation of independent edits. | 02 | High · S |
| 07 Revision | Change one source twice. Prove which occurrences refresh and which remain untouched. Retain the last valid preview and warn when a question's premise needs editorial review. Never silently rewrite past attempts. | 03, 06 | High · S |
| 08 Second guide | Author the calculus guide using source alone. Count every intervention. If engine work is necessary, record the failed attempt, repair only a demonstrated shared gap, and repeat with a fresh endpoint variation. | 03 | Medium · S |
| 09 Practice | Create prediction and contrast cases for both questions. Keep attempts local and revision-bound. Revisit an older answer after changing the source. Test at the data layer until the interaction is reviewed. | 02 | Medium · S |
| 10 Author assistance | From a question, return the smallest useful example, editable slots, constraints and source evidence. Apply a bounded proposed number change through existing commands with preview, rejection, one undo and stale-target protection. Use recorded or synthetic fixtures only. | 02 | High · S |
| 11 Linear maps | Check recovery for invertible, rank-one and zero maps. Exhibit an explicit collision when recovery fails. Test coordinate changes in a skew basis, round trips and dependent-basis rejection. | 01 | Medium · S |
| 12 Eigenvectors | Compare distinct real, scalar, defective and rotation cases in bounded real 2×2 examples. Verify the characteristic polynomial, eigenpair residuals and independent directions. Preserve the [fixed tutorial](../../../src/tutorial/eigenvector-attentional-surface/eigenvector-math.ts). | 11 | Medium · S |
| 13 Local linearity | Use [existing Jacobian projection](../../../src/math/algebra/jacobian-projection.ts) for an affine and a quadratic plane map. Check exact affine agreement, error under step halving, singular points and missing bases. | 11 | Medium · S |
| 14 Fresh test | After freezing the workflow, choose an unused question from the existing references. Record it before attempting a third short explanation in existing views. Compare effort with 01 and report all required engineering. | 03, 10, 11 | Medium · S |
| 15 Scale | Measure discovery, first usable reading, mounted players, retained listeners and edit invalidation on 1, 10 and 100 linked sources. Verify inactive readers release resources. Fix measured regressions at their owners. Trace the outstanding resize warnings separately. | 03 | High · B |
| 16 Handoff | Reopen exact outputs, rerun integrated checks, verify backup and produce one short review with a working candidate URL, source examples, costs, open failures and the next decision. | All eligible work | B |

Rows 11–13 deliver checked, discoverable mathematical examples and gaps
through existing owners. Their value is the ability to build contrasts from
the same map and explain what changed. No general eigensolver, CAS, new
animation family or unsupported claim of editable visual coverage. Rows
05–10 may proceed independently of 04's visual judgment within existing
interfaces. Do not claim a second interactive guide until that gate passes.

## How to run it

- Proposed ceiling of 48 hours from approval, with the last two reserved
  for verification and closeout. This is an upper bound. Stop early when
  all eligible outcomes are exhausted. At the cap leave an exact resume
  point. If a required review is still pending, report a human checkpoint.
  No unattended uptime guarantee.
- One integration owner on the stewardship branch. Separate content, domain,
  reader and persistence changes by owned paths. Use one heavy local process
  and one test worker at a time on the 8 GiB machine. Continue light work
  while heavy work is paused. Protect the product server on 8000, API on
  8001 and existing personal data. Use isolated browser ports and storage.
- Start with focused checks selected by `npm run verify:impact`. Run
  `npm run check:notebook-authoring` and `npm run check:imports` as relevant.
  Batch architecture, full types, maintenance, production comparison and
  isolated Chromium at integration. Add a focused Firefox return check
  for persisted navigation. Retain release gates without running the full
  release matrix after each change.
- Keep progress in Theseus following approval. Checkpoint each recoverable
  package, back up at least hourly and verify the remote tip at handoff.
  Report meaningful capabilities, failed assumptions and remaining decisions.
  Give a substantive summary at each guide, at the 24-hour mark if still
  active and at closeout. A failed comparison, blocked gate or unverified
  caller remains visible.
- Exclude branch merges and deletion, deployment, paid or live model calls,
  external services, additional agents or worktrees, a scheduling engine,
  a redesign of chat, and migration of personal notes. Stop for an actual
  safety or authority boundary. No automatic refill.

## Judgment on return

Show the opening example, take the detour, restart, then inspect the original
prediction against the new evidence. Can the reader tell what they were
trying to understand, what changed and why they came back? Separately,
show the author the exact changes needed for the second and third examples.
A successful build cannot settle either educational quality or learning.
