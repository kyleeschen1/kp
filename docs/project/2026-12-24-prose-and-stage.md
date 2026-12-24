# An article you can skim, inspect and unfold

**Approved** · December 24, 2026 · The author's “go” selects the full proposal
at `ac94cfe7b`. [Theseus](../theseus/nodes/run-contracts/run-contract.kp.prose-and-stage.json)
owns progress and [the task](../theseus/nodes/tasks/task.kp.prose-and-stage.json) holds the evidence.

The [discussion and return questions](reviews/2026-12-24-math-rendering-and-spacing.md#prose-over-a-continuous-stage)
record how the idea changed. The author wants the next pass to address the
whole discussion. I recommend one readable article as the way in, with working
comparisons for every line of inquiry. Review them together. The tradeoff is
more work on interaction, typography and actual browser cost, with fewer new
lessons. An outline, a type specimen or a benchmark alone would leave the main
question unanswered.

**What should survive closing the animation?** A reader can tell why a single
input appears twice, see which sum gets squared and find the exact definition,
graph point or line of code that explains it. A teacher can change the example,
the assumed background and the degree of explanation without drawing the
animation again.

## The experience to judge first

Use the existing [composition](http://127.0.0.1:8217/experiments/math-layout/course.html?view=substitute&order=fg&at=0)
over the reals. The written page gives $f(t)=t^2+t$ and $g(t)=t+1$ once.

| What the reader sees in the foreground | What happens on the stage underneath |
| --- | --- |
| $f(g(x))$ and a reason to look at the two uses of $t$ | The opening reading holds. Follow one intact $g(x)$ into both places in the rule for $f$. |
| $g(x)^2+g(x)$ and the reason the square must cover a whole sum | One record joins the page. A working copy takes over and both calls admit the same $x+1$. |
| $(x+1)^2+(x+1)$ and a check at $x=2$ | The result settles. The page keeps the expression and the check $3^2+3=12$. The reversed composition gives 7 here. |

Try reading the text alone, dragging backward halfway through the first
operation, opening a reason inside a reason, then jumping directly to the
result. Switch off motion. The reference, the three written states and the
reason for each move should suffice. In particular the learner must be able to
distinguish a historical copy on the page from a second operand in the algebra.

**Host and authority.** Give the candidate its own entry in the
[local math layout lab](http://127.0.0.1:8217/experiments/math-layout/), provisionally
`/experiments/math-layout/passage.html`. Keep the existing example as the control.
[Composition](../../src/experiments/math-layout/course/composition.ts) owns the
definitions, replacement sites, two orders and evaluator. [Proof steps](../../src/experiments/math-layout/course/proof-tracks.ts)
and [KP Equation](../../src/experiments/math-layout/course/piece-tracks.ts) already
supply ordered roles, placements and motion. Use retained SVG, accessible
mathematical readings and real document text. Preserve the boundaries of the
graph, code and diagram sources below. A reusable outline, an object, an
occurrence in a revision and its visible copies are different things.

**What to borrow.** The [physics rail](http://localhost:8000/experiments/mechanics-relations/#energy-from-momentum)
supplies context, uninterrupted dragging and exact return. Its [static edition](http://localhost:8000/experiments/mechanics-relations/static.html#energy-from-momentum)
is the reading control. The [accepted fractional reader](2026-10-29-document-theater-ui.md#readable-context-across-generous-spacing)
supplies generous spacing and a readable explanation throughout a handoff.
The new test puts prose in front. Preserve [shared presentation ownership](principles/reasoning-passage-presentation.md),
[passage vocabulary](principles/motion-passage-vocabulary.md), [scroll coordination](../../src/tutorial/kp-tutorial-page-scroll-coordinator.ts)
and [direct and rebased travel](../../src/tutorial/kp-tutorial-motion.ts).
Keep the earlier lab's [timing and style references](2026-12-24-math-authoring-night.md#start-with-the-reading-experience).
New optical and motion choices stay selectable in the lab.

## Work in the next pass

All the rows below are requested outcomes in this proposal. There is no
optional backlog to consume spare time. Work in order within each group.
Choose the highest eligible row if a local review or blocker holds another.
The dependency column names facts or working inputs. A dash means the
existing examples suffice. **S** checks the source, math and state, **V** adds
a focused visual and interaction check, **B** adds measured browser or build
evidence, **I** checks the integrated result. Details follow the tables.
Each ID is a reversible unit with its checks and evidence. Combine coupled
changes in one checkpoint when splitting them would leave a broken reader.

### 1. Make the foreground article work

The highest risk is visual competition. Get the static reading and both
exchanges right before adding inspection. Keep experimental controls out of
the reading path.

| ID | Deliver and test | Needs | Check |
| --- | --- | --- | --- |
| `paper` | Prepare searchable prose, the permanent definitions, three equations, reasons and stable anchors from the checked example. Read a compact list with JS disabled and in print. Keep one accessible reading per statement. | — | V |
| `foreground` | Put a lightly indented vertical line between left-aligned passages. Let foreground text cover the lower stage, which yields, clears, regains focus and then moves. Keep the cue readable above the action. Test slow and fast travel, both ends, wrapped text and an enlarged phone font. No empty reading interval or disappearing instruction. | paper | V |
| `record` | Leave the completed equation on the page and carry a working copy. Show the algebraic branch independently. Reverse through departure, both landings and interrupted resizing. Check for double ink at coincidence, lost marks, altered spacing, scrolling jumps and duplicate announcements. | foreground | V |
| `travel` | Drive the same position by native scroll, direct rail drag, keyboard, play, reverse, link and jump. Let the length of each line set travel independently of play rate. Compare short and generous travel with the existing 2.4 s and 1.35 s operation timing. Sample visibility separately. Fast travel goes straight to its destination. No backlog of animations. | record | V |
| `outline` | Derive a compact TOC from the passages. Make the worked example a collapsible branch with a nested explanation of scope. Adjust detail, motion and pace separately. Try direct entry into a closed branch, two returns, a font change and a switch to static reading halfway through. Preserve exact saved parent state and focus. | travel | V |

Prefer the existing [fluent and detailed readings](principles/fluent-reasoning.md).
A compact explanation can omit already-known operations while preserving
assumptions and destinations. Only map intermediate states across readings
when the actual child event is shared. Otherwise reopen the saved parent.
Keep real links and selection usable when animation is off.

### 2. Repair the math people will be following

Start with the demonstrated [same-width failure](reviews/2026-12-24-math-rendering-and-spacing.md#a-thirty-second-demonstration).
These studies have independent controls. A reader experiment can proceed
with the original font and settled endpoints while a new treatment awaits review.

| ID | Deliver and test | Needs | Check |
| --- | --- | --- | --- |
| `clearance` | Repair the fraction rule crossing the descending sum. Separate reservation, reflow, transit and release. Keep the retained factor steady, time clearance from actual ink, check reverse and interrupted motion. Cover the wide denominator where the bar stays fixed, and tall contents where a fixed percentage fails. | — | V |
| `spacing` | Preserve gaps, padding, alignment, phantoms and temporary vacancies through motion. Let neighbors, baselines, scripts, rules and the enclosing root respond to changed constraints. Fix unintended italic contacts and annotation-dependent sign spacing. Recheck the [2,704 pairs](reviews/2026-12-24-math-rendering-and-spacing.md#where-spacing-goes-wrong) using actual ink. Compare fixed and changing prose reservations without moving the reading anchor. | — | V |
| `transfer` | Move a factor between a table cell and a numerator under a radical. Compare moving and copying a graph label into slope and distance. Track an attached explanation across independent moving, scrolling and clipping parents. Reverse, resize and cancel halfway. Preserve origin, one owner per visible instance, valid signs and the undefined case. | spacing | V |
| `enclose` | Give $f(x)$ a physically enclosing pair. Compare the existing print, a closer curve and bounded reduction at rest and in $f(g(h(x)))$. Admit a fraction, then release it. Distinguish grouping, declared products and application. Compare $f(x)+1$ with $f(x+1)$ without inventing an equality. Use [established reception](principles/animation-design-diagnostic-language.md#motion-routing-and-reception-defaults). | — | V |
| `structures` | Keep the roof attached through width, height and assembly changes. Exercise a matrix row entering joined brackets, a fraction changing parents, a power moving and summation limits. Preserve legibility at the [integral split and final substitution](reviews/2026-12-24-math-rendering-and-spacing.md#what-i-would-still-be-cautious-about). Compare scope, attachment, binding, grouping by a brace, absolute values and balance at equality with still controls. | — | V |
| `type` | Reopen the three-engine adversarial sheet. Diagnose and repair supported discrepancies in display integrals and their limits, mixed nests, angled delimiters, cramped scripts, matrices, baselines, optical spacing and joins. Compare equal sizes, thin and ordinary weights, full and bounded contents. Keep a located gap for unsupported constructions. | — | V |
| `optical` | Compare true small forms with scaled glyphs. Make a working optical transition for $x^{x^x}$ and an exponent becoming a coefficient with its origin intact. Prototype compatible outlines for representative letters and a digit, showing weight, width, slant and optical size. Check all extracted families for compatibility and legibility risks. End at the correct outlines and advances. No unverified path interpolation. | type | V |

### 3. Let a reader investigate without losing their place

Use the existing [semantic readings and correspondences](reviews/2026-12-23-linked-view-specimens.md#one-clock-and-several-readings)
and the [index example](../../src/experiments/math-layout/night/indexed-sum.ts).
The main risk is a compelling visual implying a false relationship.

| ID | Deliver and test | Needs | Check |
| --- | --- | --- | --- |
| `syntax` | Select a glyph or implied operation at rest and mid-flight. Show pronunciation, syntax, binding, role, expansion, interpretation, first use and related definitions. Follow either descendant to the same source and return to the chosen one. Test an ambiguous hit, invisible copy and stale revision. | — | V |
| `tug` | Compare a single quiet synchronized nudge, a reader-controlled tug and a still outline. Select $j$ or $i$ across a sum, its expansion and a linked reading. Equal spelling outside scope stays still. Pause, release, rewind and recover the exact pose with stable targets. | syntax | V |
| `depth` | Tilt and separate meaningful planes in the nested radical and the two sum-of-squares readings. Lift only the base of the selected power. Keep labels upright, descendants transformed once and edges attached. Combine nesting with cross-cutting focus. Try occlusion, flat mode and reduced motion. | syntax | V |
| `return` | On the article, pause on the second $g(x)$, inspect the input and its role in the outer function, visit the definition and unwind twice. Return to the same revision, passage, occurrence, progress, settings, viewport anchor and focus. Keep reader gestures separate from authored motion. | outline, syntax | V |

### 4. Give dense material a permanent form

Keep a few working readings beside their static evidence. These are individually
scoped comparisons using existing domain examples. They can proceed independently
of the new scroll treatment. A finished page should still answer the question
when the moving stage is covered.

| ID | Deliver and test | Needs | Check |
| --- | --- | --- | --- |
| `definition` | Keep the precise definition, assumptions and two example inputs visible. Link each use to its condition, a valid case and a near miss. Compare a single static definition reused across paragraphs with a step-by-step construction. Include the case that reads better without motion. | paper | V |
| `graph` | Use [market choices](../../src/experiments/math-layout/night/market-model.ts) and a fixed-axis comparison. Leave both equilibria and relevant curves on paper. Generate a walkthrough from selected contrasts. Follow one shock through perfect competition, monopoly and other supported models. Identify the missing assumptions for monopolistic competition. Distinguish movement along a curve, a shifted curve, a pure rewrite and an undetermined result. | — | V |
| `code` | Leave one selectable code listing and a worked trace. Link a line to the relevant passage, inputs, control flow, changing values and return. Reuse the expression extraction and [heap trace](../../src/experiments/math-layout/night/heap-trace.ts) for a real change of parent and an array/tree step. Test wrapping, indentation and stable identities. No arbitrary code execution. | — | V |
| `diagram` | Keep a complete labeled diagram available while a commutative square unfolds and a network changes. Trace each path, open its arrow definition and distinguish a geometric rearrangement from a broken equality. Check endpoints on moving node boundaries. | — | V |
| `matrix` | Select an entry, project the same multiplication into row, column, compatible block, dot product and stack views. Preserve the two different reasons for a zero. Retain a readable matrix on paper and reject incompatible partitions. | — | V |
| `editions` | Bring the permanent definitions, a graph and a short listing into the reading comparison. Test a static overview, the illustrated article and a focused close-up. Compare paper and live readings side by side at one revision. Preserve code selection, labels and alternatives on narrow screens. | paper, definition, graph, code | V |

### 5. Reuse without coupling independent views

Measure a real bottleneck before introducing a cache. The [initial counts](reviews/2026-12-24-math-rendering-and-spacing.md#repetition-optical-size-and-rewind)
suggest leverage and give no browser speed guarantee. Keep a reproducible
control. A well-supported decision to retain the current path is a result of
these comparisons.

| ID | Deliver and test | Needs | Check |
| --- | --- | --- | --- |
| `scales` | Show one derivation as an outline miniature, live stage, tracking magnifier, pinned written record and independently paced replay on one page. Reuse a sample for synchronized views. Vary times, spatial scales and level of detail independently. Neither a rewind nor an edit may silently move a pinned record. | — | V |
| `use` | Build equivalent retained-path and SVG `defs`, `symbol` and `use` versions for a glyph, an expression and a synchronized scene. Pressure local color, clipping, role selection, hit testing, IDs, optical size, text alternatives and a frozen copy. Choose by measured work and correctness. | scales | B |
| `reuse` | Reproduce the 256-cell result. Safely share shapes, compatible subexpressions, layouts, transitions and simultaneous pose samples where profitable. Compare cell, row and all, in sync and out of sync. Vary font, widths, role bindings and revisions. Test bounded storage, invalidation and independent disposal. A stale, conflicting or approximate match must not silently share geometry. | — | B |
| `rewind` | Compare prepared playback against retained endpoints and batched browser measurement on the same content. Seek over many steps, reverse, interrupt, jump while folded, change type size, hide and return. Separate cold setup, parse/layout, geometry reads, sampling, changed marks, browser paint, dropped frames, memory and compressed delivery. Include real rendering traces and uncertainties. | travel, scales, reuse | B |

### 6. Let a teacher create a second reading

The transfer test is whether the lesson can change through checked inputs.
Reuse [existing reference material](reviews/2026-12-23-reference-tables.md)
and [the spring and substitution trials](reviews/2026-12-24-math-authoring-review.md#3-how-much-can-a-teacher-change-by-editing-the-source).
New subjects use a finite worked example and an explicit limit.

| ID | Deliver and test | Needs | Check |
| --- | --- | --- | --- |
| `input` | Build the same object directly and through bounded KP LaTeX. Fix lost explicit thin space while preserving meaning. Keep spans, IDs, ambiguous function/product readings, bound names, domain conditions, semantic macros and round trips. Reject unsupported input with a located repair and keep the last valid draft. No reference engine on the prepared reader path. | — | S |
| `objects` | Expose a local, queryable inventory of objects, prerequisites, roles, alternate forms, transformations, static illustrations, near misses and checks. Open a Fourier expression and a Hessian by role. Distinguish a synonym, a macro, a conditional rewrite and a genuine change of model. | input | V |
| `tables` | Selectively animate a reference row, compare a pinned alternative, expose a semantic diff and explain a rule match. Work a derivative and an integral with an almost-matching numerator. Change one coefficient and show which step disappears. Turn a distinction into a cloze, a relationship question and an unaided new example with feedback. Keep hidden answers out of accessible and visual output until reveal. | — | V |
| `books` | Reuse completing the square in a quadratic and an integral with different notation. Reach the same reason through two books, a table and a problem. Traverse backlinks in both directions. Preserve distinct visits and old revisions. Check compatibility for Gaussian, conic and optimization uses before linking them. | objects | V |
| `teaching` | Give a teacher goals, assumed skills, assessed skills and optional reasons. Produce two local readings of one mechanics example, changing calculus and vector prerequisites independently. Check level changes, missing prerequisites and what the problem actually tests. Offer the same bounded inventory and validation to a model through an example request and checked response. Separate reuse, adaptation and unsupported proposals. | objects, tables | V |
| `transfer-test` | Change an argument and a prerequisite in the source. Regenerate text, notation, links, static records, working motion and a question from the same bindings. Compare compressed and explanatory readings. Record any extra code, layout or timing edits. Use the [subject map](reviews/2026-12-23-math-layout-lab.md#applied-mathematics-and-other-entrances) to identify what transfers and what would require new domain authority. | outline, books, teaching | V |
| `review` | Deliver one local entry with the article first and direct links to all comparisons. Give a short inspection sequence, measured changes, costs, remaining defects, blocked cases and restoration instructions. Check the combined lab and isolation of existing readers. | All eligible work | I |

## What a go would authorize

One new, bounded pass through the named lab work, including implementation,
local evidence, fixes and independent visual comparisons. **Bring the work
together on the same page.** At $x=2$, follow 2 into 3 and then 12 through
the expression, a graph and a short listing. The printed example keeps all
three values. Change the input and follow the same chain. Use the separate
market, heap, matrix and typography studies to challenge what the main article
cannot show. A collection of disconnected studies would miss the goal.

I propose **up to 24 hours from go**, including a final 90 minutes for
verification, recovery and handoff, subject to the actual available session.
This is a ceiling. The last round took about 2 h 45 min. The unknowns here are
real browser paint, nested navigation, optical transitions and the cost of
integrating the readings. Finish earlier when the checks and evidence are in.
No waiting to consume the allowance.

- After approval, follow [KP delivery](../../.agents/skills/kp-delivery-loop/SKILL.md)
  with this proposal as the source for a single new Theseus contract. Use the
  IDs above for scope and dependencies. Theseus alone records live progress.
  Leave the [previous run](../theseus/nodes/run-contracts/run-contract.kp.math-authoring-night.json),
  its visual decisions and existing holds alone. Follow the [authoring entrypoint](authoring/llm-generation-entrypoint.md)
  for new material. Reuse existing owners for semantics, layout, selection,
  attention and the clock. Keep handwritten trials distinct from model output.
- A go includes all named **isolated** exemplars and their comparison on the
  article without routine interim signoffs. Keep the main comparison usable
  with existing treatments while a visual choice is open. If a decision blocks
  one item, record its evidence, pending question, affected dependents and
  exact return point. Continue the other authorized work. Preserve visual review
  before generalizing a treatment, making it a default or taking it elsewhere.
  Stop if no eligible work remains, the user pauses, a required gate cannot be
  repaired safely, the limit arrives or a real safety or scope boundary intervenes.
  Report unfinished work as unfinished.
- Allow local lab sources, examples, build entries, stable tests, measurements
  and evidence. For an observed failure in an existing shared owner, permit a
  narrow repair with a reproducer and preservation checks for existing callers.
  Keep each independent type, motion, data or host change reversible with its
  tests. Commit checked units and back up the approved feature branch under
  [the standing policy](decisions/2026-10-05-git-checkpoints-and-backup.md).
  Preserve unrelated work. Do not change budgets to conceal regressions.
- Preserve [case 01](reviews/2026-12-23-math-layout-lab.md#review-the-second-factor),
  the reference sheets, prior lab links, the native KaTeX compositor, physics
  and fractional readers, the editor lane and production entry points. Keep
  unsupported transformations explicit as typed repair gaps. No invented
  motion to cross a missing binding. No new service, paid or live model call,
  real student history, extra agent, scheduling, merge, publication or deployment.

## Evidence and finish line

1. **S.** Use `npm run verify:impact` for the owned paths, focused regression
   and failure cases, `npm run test:math-layout` and `npm run typecheck:math-layout`
   at the applicable boundaries. Include independent math or interpreter
   checks, correspondence and negative cases. Compare seek, forward, reverse,
   cancel, resume and disposal at matching states. Repeat after actual reflow.
2. **V.** Use `npm run visual:math-layout` with a focused Chromium selection
   during discovery. Check both ends, an interior frame, passage crossover,
   reversal and a rapid jump. Include narrow and desktop reading, font change,
   keyboard focus, selection, contrast, reduced motion, print and no-JS at the
   article boundary. Verify which ink owns each coincident position. Distinguish
   intended contacts, assembly joins and real collisions. Keep aesthetic
   choices open for review.
3. **B.** Measure the built route in a named browser and repeatable workload.
   Guard prepared playback against reparsing, retypesetting and token geometry
   reads. Record actual exceptions for outer layout or invalidation. Check
   teardown and warm reuse. Compare with the [first measurements](reviews/2026-12-24-math-layout-measurements.md)
   and a retained control. Include costs, regressions and a keep or reject
   decision for each optimization. Do not project a Node timing onto a browser.
4. **I.** Run the combined scope, relevant repository gates, both builds,
   types, affected reader preservation and production isolation checks.
   Validate Theseus records after changes. Keep any pre-existing failing
   gate distinct from a new regression. Reproduce, repair and rerun affected
   failures. Reserve broad device certification for promotion.

**One human review.** Skim the article, reverse the first copy, open and
close two levels, then compare the printed page. Can you explain why one
input appears twice and which sum is squared? Does the prose stay in charge?
Do the parentheses suggest containment while still, and does a tug or tilt
teach anything the still view missed? Finally compare the compact and slower
readings, then change the example through the teacher source. The handoff
should make each answer easy to inspect with working links and a short list
of remaining decisions.

Finish when the integrated experience and each named result have checked
evidence or a clearly identified outstanding gate. Only the former counts
as delivered. A visual candidate ends at human review. After acceptance,
use a structurally different caller before proposing shared adoption. When
choosing that caller, revisit [the supply shift and the code trace](reviews/2026-12-24-math-rendering-and-spacing.md#what-stays-on-paper).
When choosing a full typeface, revisit [the optical comparison](reviews/2026-12-24-math-rendering-and-spacing.md#repetition-optical-size-and-rewind).
An installable font across the entire alphabet, exhaustive TeX compatibility,
production replacement, a complete curriculum and evidence of improved learning
each need their own decision. This pass supplies working examples and measured
limits for those decisions.
