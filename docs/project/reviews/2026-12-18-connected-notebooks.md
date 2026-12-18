# Connected notebooks · Can I recover what went in?

**December 18 · approved by the user for an away run.** The
[educational charter](../strategy.md) is accepted. Starting revision `4ad7db265`,
with engineering baseline `1fca1e535`. Theseus owns execution in
`run-contract.kp.connected-notebooks-20261218`. Keep the deferred
matrix insertion review and older contracts intact. The global planner still points to an older blocked
contract. Do not treat it as authority for this work.

## Try the connected notebooks

**One decision remains.** Does a trip into the algebra help someone
turn “Where did my x go?” into “Could I change the input without changing
the output?” In [Why don’t some matrices have inverses?](http://127.0.0.1:4196/experiments/fraction-notebook/?notebook=matrix&journey=inverse)
two outputs have a zero in the same place. One map erased a direction.
In the other, two contributions happened to cancel.

1. Choose **Go to the column question** → **Keep a prediction or question**.
   Pick a column and write what you expect or where you lost the thread.
   Choose **Keep this first thought**. You can also just pick a column
   and continue without writing.
2. Open **Follow the columns**. Stop partway through, choose **How do we
   get the input back?** and reload. Open **The question you came from**.
3. Choose **Return to the columns**. Look for your words, selected column
   and the same instant. What would you ask now? Try the last map unaided.

Keep the same browser profile and address. Clearing site storage removes
your private notes. To restart from the main checkout, use
`cd .worktrees/stewardship-20261216` then `npm run preview:journey`.
The static review on 4196 runs separately from the product on 8000.

### Follow the idea elsewhere

These are plain readings. Only the inverse guide tries the new interaction.

| Start here | Look for |
|---|---|
| [Can I turn down just the guitar?](http://127.0.0.1:4196/guides/sensors.txt) | Two recordings can carry one piece of information. |
| [How much extra sailcloth?](http://127.0.0.1:4196/guides/derivative.txt) | Halving a side change quarters the missing corner. [Check the area](http://127.0.0.1:4196/experiments/polynomial-accumulation/?case=linear&a=1&b=1.5&p=1) under x, then double 5/8 for 2x. |
| [Why four numbers?](http://127.0.0.1:4196/guides/jacobian.txt) · [Start with geometry](http://127.0.0.1:4196/guides/geometry-first.txt) | That corner returns as a change the Jacobian misses. Both orders use the same eight sources. |
| [Will the rooms cool down?](http://127.0.0.1:4196/guides/stability.txt) | The meaning of −2 changes with the clock. |
| [Will the sign fit?](http://127.0.0.1:4196/guides/arch.txt) | Two arches agree at the chalk mark. Only one has room there. |

**What the trial established.** The [six guides](../../../content/authoring/journeys)
make 32 references to 25 distinct notebook revisions. The Jacobian guide
takes four sources directly from the sail and mixer. The sail, mixer and
held-out arch each needed one content module plus checks, with no changes
to the application, CSS or renderers. Guide assembly still requires
TypeScript.

**Next teaching test.** Let a first-year student use just the guide in a
fresh browser profile. On return, ask “What were you trying to find out?”
Let them point if that’s easier. Later, before showing the mixer, try
“Two microphones each give me voice plus guitar. Both read 7. Can I
work out what I’d hear if I halved just the guitar?” Listen for whether
they try two possible mixes on their own. Finding their place and
recognizing the idea elsewhere are separate achievements.

### Try one edit

Save [the first arch notebook](http://127.0.0.1:4196/guides/arch/arch-width.json).
In the [quadratic editor](http://127.0.0.1:4196/experiments/fraction-notebook/?notebook=quadratic),
press `C-x C-x`, run `notebook.import-quadratic` and select the file.
Change b from 2 to 0. The height at the chalk mark stays 3. The room
for a sign at that height disappears. The original prose now needs review.

Use `notebook.export-json` and pass the downloaded file to
`npm run --silent author:journey -- arch --compare mathematical-notebook.json`
with its actual path. Expect **one graph** to refresh and **both questions**
to need review. Run `notebook.undo` once, export again and compare the
new download. Both lists should clear.

To move the interactive guide, open [the inverse file](http://127.0.0.1:4196/guides/inverse.json)
via `notebook.import-matrix` in the [matrix editor](http://127.0.0.1:4196/experiments/fraction-notebook/?notebook=matrix).
It excludes private records. Its checksum detects changes but cannot
authenticate an author. Avoid editing the same note simultaneously in
multiple tabs. A restored hint does not count as a new request for help.

<details>
<summary>Authoring evidence, costs and limits</summary>

The [resolver](../../../src/fraction-notebook/journey-compose.ts) checks
the order and links to questions, explanations and v3 mathematical
notebooks. A [derivative](../../../src/fraction-notebook/quadratic-reuse.ts)
can follow a local quadratic or keep its revision. A guide keeps the exact
reviewed revision. The guide logic spans 16 `journey-*.ts` modules
(1,512 lines) and a 44-line stylesheet. It uses the existing host.
The standard reader remains the default.

```sh
npm run --silent author:journey -- --find "Why does the result point straight up?"
npm run --silent author:journey -- jacobian --route content/authoring/journeys/requests/geometry-first.json
npm run --silent author:journey -- --evidence eigen
npm run --silent author:journey -- arch --notebook arch-width
```

| Trial | First local result after writing the source | Editorial repairs |
|---|---|---|
| Matrix baseline | 0.39 s per notebook | Six inputs and two prompts. No guide. |
| Sail | 0.66 s for text, 0.30 s for JSON | Tightened the graph window, explained strips without hints, named the exact totals control. |
| Sensors | 0.35 s each for text and JSON | Clarified the readings and calculated both possible remixes. |
| Arch after freezing at `d8866138f` | 0.47 s for JSON, 0.70 s to open the imported notebook for reading | Pointed to a visible crossing and gave both equations. The tab remembered reading mode on reopen. |

These timings come from separate runs. The arch took about 31 seconds
from recording the question to first JSON in this session. The ordinary
graph repeats its formula. The collapse uses arrows. Animating a whole
grid remains open.

The [real eigenvector check](../../../tests/fraction-notebook-journey-eigen.test.ts)
covered all 194,481 two-by-two matrices with integer entries from −10 to
10 in its exhaustive mode. The [Jacobian check](../../../src/math/authoring/plane-approximation.ts)
compares the derivative with the actual change and the exact remainder.

[Chromium](../../../tests/fraction-notebook-journey-scale.browser.spec.ts)
took a median 221, 229 and 235 ms to open one player among 1, 10 and 100
sources in three trials each. At 100, eliminating repeated checks cut
resolution from 45.7 to 30.9 ms and indexing from 40.9 to 24.1 ms.
One later run took 290 ms to open, 0.4 ms for one edit after setup and
left 99 passages untouched. Tracked listeners, observers and frames
returned to baseline. Heap retention and real phone speeds are unmeasured.

[Production builds](../../../scripts/measure-notebook-mathematics.ts)
estimate 32.8 kB of gzipped JS to open the guide, down from 109.6 after
separating compilation. Selecting columns brings the total to 222.8 kB.
Against `4ad7db265`, the ordinary editor went from 194.9 to 198.5 kB,
all notebook JS and CSS from 668.1 to 694.7 kB. The native reader stayed
at 124.8 kB initial JS. Estimates exclude fonts and network overhead.

[Practice](../../../src/fraction-notebook/journey-practice.ts) and
[proposed edits](../../../src/fraction-notebook/journey-proposal.ts)
use local data and synthetic requests. Each practice attempt preserves
the original edition and whether each kind of help was first opened before
or after keeping the first thought. Repeat openings do not accumulate.
There is no grade or live model. The static review has no chat service or fraction compiler.

**Verification through `ea45e67f5`.** 7,919 server and unit tests passed with one
worker. The first run exposed five failures also present at `4ad7db265`.
The repairs covered exact KaTeX output, links to decision history and
the generated equation dependency graph. The existing editor and chat passed 83
Chromium checks. The return passed ten cases each in Chromium and Firefox.
Run `npm run visual:journey-preview` or append `-- --firefox` to check the
running review, including both downloads and undo. The main app still
warns about two large chunks for Three.js graphs and the animation
workbench. No rollout or merge.

</details>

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

## The learner's experience

Write for a college freshman who can multiply a matrix and wonders why
anyone would want its inverse. Give them a reason to care before asking
for a calculation. Avoid "obviously", filler praise and surprise prerequisites.
Offer a hint, the whole reasoning or a route into the algebra without
requiring a wrong answer.

### Why don't some matrices have inverses?

> I multiplied a number by three and got twelve. What did I start with?
> Now I multiplied a number by zero and got zero. What could I have started
> with? Keep that second question in mind as we move from numbers to points.

1. Stretch a grid horizontally, then ask how to undo the stretch. At zero
   horizontal scale, show one point on the vertical axis. Pause before
   revealing the entire horizontal line of possible origins. Use the
   existing projection and matrix examples to compare (1, 2) and (−1, 2).
2. Ask what change in the input is invisible. Trace it from the arrows back
   to the columns. Give that idea a name, the kernel. Connect independent
   directions, rank, lost area and determinant. For real 2×2 maps distinguish
   one, infinitely many and no solutions for a given output.
3. Return to the familiar columns (2, 1) and (−1, 2). The input (1, 2)
   produces (0, 5). Is information lost? A coordinate cancelled, yet the
   determinant is 5. Offer the inverse calculation after the prediction.
   Withdraw all highlights and change the matrix. Can the learner produce
   a collision or explain why none exists?

### Three ways back into the mathematics

- **How can two sensors tell us only one thing?** Each reports the sum of
  two inputs. Change one sensor to report their difference. Reuse the
  inverse guide's collision passage with different operands. Ask what the
  second reading buys us. Distinguish exact recovery from sensitivity to
  measurement error. Return to the original columns.
- **Why does a derivative give a good approximation?** At x = 1 on x²,
  predict the error of a tangent estimate, then halve the step. The exact
  remainder is h². Contrast an affine function. Make the independent
  calculation available. Retain signed accumulation as an optional detour
  using the supported x preset and explicitly accounting for the factor
  of two in 2x.
- **Why is a Jacobian a matrix?** Combine the previous arguments. For
  F(x,y) = (x+y, x+y+(x−y)²), the Jacobian at the origin is the original
  two-sensor sum matrix. The direction (1,−1) disappears to first order.
  The second output still changes by 4h² along (h,−h). Ask precisely what
  was lost. Use x³ at zero to challenge the claim that a singular derivative
  alone rules out local injectivity.

A short economics or physics application asks **when does a disturbance
die away?** Compare the multiplier −2 in a discrete recurrence with the
rate −2 in a continuous equation. One alternates and grows, the other
decays. Connect to eigenvectors along a real invariant direction. Require
explicit time conventions and model assumptions.

### What happens when I get stuck?

The learner can point before finding words. Separate the original uncertainty,
what they expected, assistance requested, and the sharper question on return.
“I see why that step is legal. How would I know to try it?” is an important
advance. Preserve the first question alongside its revision. Offer hints and
answers freely. A question, a prediction and an unaided transfer attempt
are different evidence. A request for help need never become a judgment
about a person. Keep this private by default. Apply this to 04 and 09.
Leave portfolios, ranking, proctoring and assessment validity studies outside
this trial.

### What travels with a passage

Let an author or LLM change the route, framing, examples and depth.
Identify purpose, prerequisites, assumptions, consequences, semantic focus,
allowed edits, source revision, entry and return points. Keep inseparable
reasoning together. Demonstrate two different orders with the same pinned
passage. Reject a rearrangement that removes a required premise. Prefer
existing metadata and validators. Add fields only where the trial needs them.

These are editorial candidates. Human review decides whether attention is
well directed. A guided prediction, a later unaided attempt and a new
application give us ways to investigate transfer without claiming it.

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

## Approved work and dependencies

Aim for the sensor and calculus guides and the held-out explanation to require
zero changes to hosts, renderers, CSS or application code. Count new content
files, time to first usable preview, manual repairs, and any claims the
system could not verify. A needed engine change is useful evidence and a
miss against that target. Preserve the first result when repeating a trial.

All rows are intended work, including the applications, advanced mathematics
and integration. Continue after the first successful guide. Choose the
highest eligible row, park a local decision with its dependencies and continue
independent work. Each row is independently reversible with its checks and
evidence. F means focused invariants, S adds affected types and integration,
B adds representative browsers, builds or repository gates as specified.

| ID | Outcome and decisive evidence | Depends on | Risk / checks |
|---|---|---|---|
| 01 Baseline | Replay the two earlier exemplars and author one fresh variation. Record steps, elapsed time, files touched, source duplication and exactly where authoring requires code. | — | Low · F |
| 02 Address | Resolve a notebook, revision, occurrence and meaningful member such as a column. Reorder, duplicate, delete and reopen. Missing or changed targets must never silently select a neighbor. | 01 | High · S |
| 03 Compose | Author the inverse guide from checked references. Preserve the collision passage as a reusable unit. Reject missing sources, conflicting revisions, unsupported views and unbounded recursion with a specific next action. Keep an ordinary linear reading usable without opening a detour. | 02 | High · S |
| 04 Return | Exercise the first opt-in interaction. Recover question, selected member, source revision, prediction and supported player checkpoint through reload, Back and interrupted navigation. Keep the main reading position independent. | 03 | High · S plus one Chromium smoke and human checkpoint |
| 05 Transfer | Open a pinned local export in a fresh browser profile without the author's database. Check conflicts, corrupt files and interrupted import. Exclude personal chat, attempts and private drafts. | 03 | High · B |
| 06 Reuse | Exercise matrix copy, derivation and transclusion. Add a bounded quadratic-to-derivative dependency in a second notebook. Test live and pinned updates, withdrawal, undo, and preservation of independent edits. | 02 | High · S |
| 07 Revision | Change one source twice. Prove which occurrences refresh and which remain untouched. Retain the last valid preview and warn when a question's premise needs editorial review. Never silently rewrite past attempts. | 03, 06 | High · S |
| 08 Second guide | Author the derivative guide using source alone. Count every intervention. If engine work is necessary, record the failed attempt, repair only a demonstrated shared gap, and repeat with a fresh endpoint variation. | 03 | Medium · S |
| 09 Practice | Create prediction and contrast cases for inverses and derivatives. Withdraw cues on the second encounter. Keep attempts local and revision-bound. Revisit an older answer after changing the source. Accept valid alternatives. Test at the data layer until the interaction is reviewed. | 03, 08 | Medium · S |
| 10 Author assistance | From a question, return the smallest useful example, editable slots, constraints and source evidence. Apply a bounded proposed number change through existing commands with preview, rejection, one undo and stale-target protection. Use recorded or synthetic fixtures only. | 02 | High · S |
| 11 Linear maps | Check recovery for invertible, rank-one and zero maps. Exhibit an explicit collision when recovery fails. Test coordinate changes in a skew basis, round trips and dependent-basis rejection. | 01 | Medium · S |
| 12 Eigenvectors | Compare distinct real, scalar, defective and rotation cases in bounded real 2×2 examples. Verify the characteristic polynomial, eigenpair residuals and independent directions. Preserve the [fixed tutorial](../../../src/tutorial/eigenvector-attentional-surface/eigenvector-math.ts). | 11 | Medium · S |
| 13 Local linearity | Use [existing Jacobian projection](../../../src/math/algebra/jacobian-projection.ts) for an affine and a quadratic plane map. Check exact affine agreement, error under step halving, singular points and missing bases. | 11 | Medium · S |
| 14 Measurement | Assemble the sensor guide with the same passage as 03. Keep the setting and framing local. Verify exactly which input differences the readings conceal. | 03, 11 | Medium · S |
| 15 Synthesis | Author the Jacobian guide with the same matrix identity and the approximation argument. Check the quadratic remainder and the injectivity counterexample independently. | 08, 13, 14 | High · S |
| 16 Stability | Assemble the applied detour using two time conventions and a common eigenvector. Verify perturbations against exact recurrence and exponential formulas. | 12 | Medium · S |
| 17 Recombination | Make two reading orders from the same sources. Run a recorded or synthetic assistant request through the actual resolver. Test missing prerequisites, edited values, stale source pins and valid alternate routes. | 03, 10, 14 | High · S |
| 18 Fresh test | After freezing the workflow, choose an unused question from the existing references. Record it before attempting a fresh short explanation in existing views. Compare effort with 01 and report all required engineering. | 08, 14, 17 | Medium · S |
| 19 Scale | Measure discovery, first usable reading, mounted players, retained listeners and edit invalidation on 1, 10 and 100 linked sources. Verify inactive readers release resources. Fix measured regressions at their owners. Trace the outstanding resize warnings separately. | 03 | High · B |
| 20 Handoff | Reopen exact outputs, rerun integrated checks, verify backup and produce one short review with a working candidate URL, source examples, costs, open failures and the next decision. | All eligible work | B |

Rows 11–13 deliver checked, discoverable mathematical examples and gaps
through existing owners. Their value is the ability to build contrasts from
the same map and explain what changed. No general eigensolver, CAS, new
animation family or unsupported claim of editable visual coverage. Rows
05–19 may proceed independently of 04's visual judgment within existing
interfaces, including source-only drafts, numerical proofs and fixture tests.
Preserve the candidate at each shared change. Only 04 may introduce a new
interaction for review. An unsupported view gets a recorded gap, never an
invented visual substitute. Track missing deliverables as open.

## How to run it

- The proposed 48-hour ceiling is bounded by this session ending December 19
  at 19:39 UTC. Stop opening packages at 17:39 UTC, with the last two hours reserved
  for verification and closeout. This is an upper bound. Stop early when
  all eligible outcomes are exhausted. At the cap leave an exact resume
  point. Report a time stop if eligible work remains at the cap. Report a
  human checkpoint when only review-dependent work remains.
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
show the author the exact changes needed for each additional example, including the held-out task.
A successful build cannot settle either educational quality or learning.
