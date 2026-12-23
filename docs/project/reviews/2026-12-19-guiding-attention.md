# Guide the eye through one cancellation

19 December 2026 · [Charter](../strategy.md#three-promises-to-a-reader) · [Roadmap](../roadmap.md) · [Original watch](2026-12-18-running-watch-ftc.md#try-the-running-watch) · [Three ways back](#three-ways-back)

## A first encounter with algebra

23 December 2026 · Author's weekend report and subsequent discussion
of first impressions, algebra and reusable cards.

### One card design across lessons

**Committed direction · 23 December 2026.** The author explicitly chose
the card approach. Previous demos accumulated separate page designs,
duplicated CSS and scattered design decisions. A new explanation should
add content to the reader without inventing another webpage style.
Use the [retained watch cards](#follow-a-claim-into-a-retained-card)
as the visual and interaction reference, including for the root passage.
The author approved [delivery](#proposed-delivery) on 23 December.

The same paper, typography, palette, margins, corners, shadow, responsive
geometry and scroll behavior should have one owner. Keep prose above the
stage, inline entrances, the gentle diagonal lift and the centered resting
position. A root has no parent question or ×. It scrolls away with the
document. A nested visit adds the exposed parent question, × and named
return. Keep the parent mounted and inert during a detour. The author's
Smalltalk analogy belongs here. The same passage can be entered directly
or reached from another passage. Its authored identity stays stable and
the reading position belongs to each visit.

**Review rule for future lessons.** Confirm which existing reader and
card implementation render the lesson. Open it beside the watch and
trace both to the same card code and style definitions. A matching
screenshot alone is insufficient. No new standalone demo page, custom
header, copied stylesheet, lesson-specific theme or duplicate navigation.
Allow domain-specific drawing and mathematical motion inside the stage.
When a new lesson needs a presentation capability, first identify the
gap in the shared card and test the smallest change with both lessons.
Preserve text, print and other projections. This decision does not
require a catalogue migration.

### Proposed delivery

**Approved · 23 December 2026 · `run-contract.kp.algebra-cards-20261223`.**
One algebra passage, one optional detour and
one familiar reader. The first reuse costs more than copying the watch,
but the next lesson should have fewer design decisions to make.

1. **Start at the watch.** Its [root](../../../src/tutorial/running-watch/entry.ts)
   originally drew brackets. [Sheet mounting](../../../src/tutorial/running-watch/closer.ts),
   [paper styles](../../../src/tutorial/running-watch/closer.css) and
   [motion](../../../src/tutorial/running-watch/card-lift.ts) are local to
   the watch. Make the top-prose minute use the existing paper surface
   at rest too. Preserve the mathematics, timing, inspection and both
   returns. Review this one reversible visual change on desktop and a
   narrow phone before applying it to algebra.
2. **Share only what the two passages use.** Move the common card frame,
   styles and entry/return behavior to one reader implementation. Keep
   watch calculations, algebra operations and native KaTeX rendering
   with their existing owners. Use an existing reader entry and a
   lesson selection or deep link. Check the actual host, equation
   assets and supported transitions before editing. Surface any missing
   capability explicitly. No new site or general framework.
3. **Teach [Isolate x](#isolate-x).** One root card carries both problems
   in sequence. Reveal the operation on both sides, simplify and check.
   Label the change of problem before raising x. Give the second problem
   a direct entry. Link “both sides” to one short explanation of why the
   step is reversible. Return to the exact equation, progress and focus.
   Scrolling alone must suffice. End with an unprompted prediction of
   the next operation. Review before extending to another family.
4. **Verify the reader and the teaching separately.** Compare watch and
   algebra on phone and desktop. Check for duplicated page styles,
   clipping, layout jumps and changes to the original watch. Exercise
   forward and reverse scroll, rapid reopening, resize, Back, Escape,
   keyboard focus, deep links, reduced motion and the text reading.
   Confirm the actual equation endpoints and intermediate operations.
   Ask a newcomer what changed between the two equations and why
   division alone no longer isolates x. Preserve the earlier reading
   and keep the algebra binding removable independently.

### Review the opening card

**Accepted by the author · 23 December 2026.** The opening card in
`cb94287fd` is the reference. The shared reader was extracted in `fd3d46ae8`.

Open the [partly shaded minute](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437)
on desktop and at phone width. Follow “the area under the curve gives
the distance”, scroll to “The seconds cancel” and follow that link.
Return twice with × or Escape. Does it feel like the same stack all the
way back to the same half-drawn rectangles? Continue through the five-second
comparison. The minute should scroll away with the article.

This first review concerns only the top-prose opening passage. The
caption and hybrid comparisons retain their brackets. The retained
minute sets the minimum space its graph and prose need in the stack.
The card styling, placement and checks can be reverted together without
touching the watch score, native notation, scroll cadence or saved links.
Use `npm run visual:running-watch -- --grep essay` for the focused check.

### Many tables of contents for one moment

23 December 2026 · Author feedback on [section changes](#review-section-changes-in-isolate-x)
and the subsequent discussion of navigation, glossaries and hermeneutic review.

**Accepted direction.** The author especially liked the titles moving from
the center into the corner. Keep that motion. The author wants effortless
navigation through an autogenerated TOC and proposed several kinds of TOC
for the **same moment**. A glossary or reference table can be both a way
to get somewhere and an excellent way to look back. The author agreed
with the broad synthesis and approved the first exemplar below.
We have no newcomer evidence for it yet.

This brings together [three ways back](#three-ways-back) and the earlier
[decision about organized references](../decisions/2026-11-26-compact-question-led-vignettes.md).
The author put gestalt and composability first. The arrangement should
let someone notice something before opening a derivation. Video can
guide attention in time. A structured explanation can also lay out the
argument in space, compress familiar parts and let the learner choose a
different organizing principle. **Each table of contents offers a theory
of how the material fits together.**

Consider [the logarithm appearing](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=0.437).
One learner wants the next step. Another remembers the earlier 16 and
wonders why division worked then. A third recognizes the small 2 but
cannot name it. They should be able to use what they remember.

| Reader's question | What the same material could show |
| --- | --- |
| Where am I? | The original question, ordered sections, current beat, suspended detour, what has been established and what it unlocks. |
| What just happened? | Unroll the derivation into simultaneous equations and reasons. Open one row to follow its transition or fold a familiar step. |
| What does this mean here? | A notation table identifies 2 as the base, x as the unknown exponent, 16 as the power's value and the logarithm as the inverse operation. A glossary follows concepts across uses. |
| What can I do, and why? | Compare addition and subtraction, multiplication and division by a nonzero number, powers and roots on the appropriate domain, exponentials and logarithms with positive base other than one. Keep conditions, justification and application distinct. |
| What might I be confusing? | Arrange examples, non-examples and close contrasts by structure. Let the learner compare the same operation in two different roles. |
| What brought me here? | Recover the motivating question and the logical prerequisites. Follow a dependency and bring its result back to the suspended argument. |
| Where else does this help? | Connect to other examples and practical consequences, such as compound growth, population doubling, radioactive decay, information and orders of magnitude. |
| What can I reconstruct? | Review established ideas, unresolved confusions and what the learner can retrieve independently. |

#### First proposal for Isolate x

**Approved 23 December 2026** · One existing reading card, two ways to find
the same step. The previous visual review is accepted. Keep the
[unassisted newcomer reading](#review-isolate-x) open and preserve its
question. Execution belongs to `run-contract.kp.algebra-reference-20261223`.

1. **Derive the destinations once.** The [score](../../../src/tutorial/isolate-x/score.ts)
   already names cues, source expressions, operations and three section
   openings. Give the opening linear problem a section name and attach
   only missing short labels, mathematical roles and comparison links to
   their source. Reuse the comparison, exponential and practice headings.
   Generate rows in score order, including the inline explanation of
   both sides. Use section, cue, occurrence and phase as needed. The line
   named `sixteen` occurs after subtracting, after undoing division and
   before naming the logarithm. They are three destinations. Never dedupe
   by displayed formula or infer a reason from a glyph.
2. **Open Lesson from the reading.** Use the settled title as an accessible
   control, a quiet equivalent before a title settles, and a keyboard
   command. Open a retained sheet inside the existing card bounds. Keep
   the title recognizable as the selected outline entry. Show four
   collapsible sections with static KaTeX landmarks, the current section
   expanded and the precise step marked. A short account of the last
   established step should orient someone stopped mid-motion. Keep the
   normal reading scroll-only. No new page, player per row or editor dependency.
3. **Switch to Compare at the same place.** Give the two worked problems
   the same rows. Pair the original problem, subtraction, the role of x,
   what dividing by 2 achieves and the operation that isolates x. Use
   short, declared local definitions for factor, exponent and base.
   Link each occurrence to its own existing explanation. In particular,
   compare 2x = 16 with 2ˣ = 16. Division is legal in both cases. It
   isolates x in the first and leaves x in the exponent in the second.
   On a phone keep each pair together, stacking it if needed. Preserve
   native type size. This small reference is the test of value beyond
   a chapter list. It costs a little editorial work to say why rows belong together.
4. **Separate looking back from moving on.** Default to section names
   and neutral labels for later material. Show established equations
   through the entry point, with an explicit option to reveal the worked
   examples for review. Never supply a solution or hint for “Your turn”.
   The entry point is a disclosure boundary, not a claim about what the
   reader has seen or mastered. Keep it while browsing. Offer a temporary
   visit with an obvious return and a deliberate way to continue there.
   Closing the outline without choosing anything restores the reading.
5. **Preserve the reader's actual place.** Use the [existing history and
   clock](../../../src/tutorial/isolate-x/passage.ts). A URL naming cue and
   progress alone loses the offset within a reading hold. Preserve that
   offset, focus, open branch and originating question as well. Keep the
   existing “both sides” return intact. Use direct seeks without playing
   intervening steps. Maintain keyboard, Escape, Back, reduced motion and
   the [text alternative](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&mode=text).
6. **Review one reversible exemplar.** Check all generated destinations,
   repeated lines, entry during a hold and mid-motion, stale targets,
   score reorder, answer disclosure, resizing and exact return. Extend
   the scoped Isolate x checks on phone and desktop viewports. Stop for
   human judgment before sharing. A reader paused at the logarithm should
   find the earlier division from the remembered 16, explain the contrast,
   and return to the same moving x without hunting. Ask whether the table
   taught something on its own. If it just duplicates the outline, keep
   the useful navigation and rethink the grouping before adding views.

#### Review Lesson and Compare

Open [the moving logarithm](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=0.437).
Select **Exponential equations** or press **C**. The marked step is
“Read the logarithm”. The last complete equation is still 2ˣ = 16.
In **Compare**, find the other 16. Follow 2x = 16 and scroll into division,
or select **Divide by 2** directly. **Return** should recover the same
moving x. **Continue here** makes the visit your new reading. Escape and
Back unwind one level at a time, including a visit to “Why both sides?”.
Use Left and Right on the tabs. The existing paper lift respects reduced motion.

At [the beginning](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x),
open **Lesson**. Compare the ordinary outline with **Show all worked steps**.
Disclosure starts over on a fresh opening. Browsing ahead keeps the initial
boundary until you continue there. The practice question stays unsolved.

**Decision for review.** Does seeing the two results together explain why
division is legal in both equations yet isolates x in just one? Can you
tell which entries open an explanation on a phone? Try the simple lift
before adding more motion. The outline, comparison and history changes in
this algebra reader are one reversible unit. Keep the accepted section
motion, the shared stack and the text reading independent. Broader reuse
and any claim about learning await separate evidence.

#### Moving between a step and the whole

23 December 2026 · Discussion after [reviewing Lesson and Compare](#review-lesson-and-compare)
at `73784c0c8`. The author said the result “looks good” and asked whether
to pop out a card or slide something in from the side. Going “in” to an
explanation and zooming out to the TOC might deserve different motion.
The author also raised settings, editing a card, asking a question and
annotating. The author agreed with exploring the distinction. This is
positive feedback on the baseline. We have no observation yet of a
newcomer recognizing the motion or learning from the table.

**Working principle.** The assistant proposed that the card determines
what something is and the relationship determines how we arrive there.
This extends the author's [Smalltalk analogy](#one-card-design-across-lessons).
A logarithm definition could appear in a nested explanation, a glossary
row, a standalone reading, an editable notebook, a flashcard or a
conversation. Keep its identity across those uses. Each visit has its own
place and purpose. The important test is whether readers can predict what
opening and closing will do without learning a vocabulary of effects.

| Reader's intention | Candidate motion and meaning |
| --- | --- |
| Go deeper into “Why both sides?” | Keep the accepted diagonal lift. The actual parent remains visible at the edge with the question suspended. |
| See where a step fits | Pull back from the current reading. Let its heading find its section in the argument. A second raised sheet can imply another detour. |
| Look at the same material another way | Slide the contents sideways within stationary paper. Lesson and Compare are peers. A side entrance for the entire TOC could obscure the change of scale. |
| Work on the object | Try tools entering from the right, keeping the target recognizable. A tool changes what the reader can do. |
| Attach a thought | Let a small writing surface grow from the selected occurrence and leave a discreet mark when dismissed. |
| Return | Reverse the relevant movement when the source is still present. Restore the question, focus and precise place even without motion. |

These are hypotheses. Depth, sideways movement and emergence from an
object may be enough. If learners cannot distinguish a tool from a peer
view, test which frame stays fixed before adding another effect.

##### First motion proposal for Isolate x

**Approved 23 December 2026** · One reversible presentation change to the
existing [algebra reading](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=0.437).
Execution belongs to `run-contract.kp.algebra-overview-20261223`.
The earlier [outline experiment](#return-cues-for-other-organizations)
comes due now. We have a working lift for comparison and three separate
occurrences of 2ˣ = 16 to test whether the movement tells the truth.

1. **Keep the destination independent of the trip.** Previously the
   [passage](../../../src/tutorial/isolate-x/passage.ts) called the same
   [lift](../../../src/tutorial/reading-cards/card-lift.ts) for the
   reference and the balance explanation. The [tabs](../../../src/tutorial/isolate-x/reference-card.ts)
   switched panels immediately. Leave the nested lift alone. Use the
   existing score, cue, landing phase, history and clock. The reader
   must still work with instant navigation. Preserve the text alternative.
2. **Pull back to Lesson.** Let the reading recede slightly inside the
   existing bounds. Keep the section title in view as it settles into
   its outline heading, then reveal the rows around the marked step.
   Keep the return label and close control legible without suggesting a
   new sheet piled above the reader. When the opening has only “Lesson”,
   take that control to the Lesson tab. Keep one clear object to follow.
3. **Test the equation as a second landmark.** At a settled
   [subtraction result](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=sixteen&p=1),
   try shrinking the whole KaTeX expression into its own visible row.
   Keep it only if it helps locate the step. At the moving logarithm,
   carry the title alone. Distinguish the last established equation
   from the unfinished step. Never finish the math on behalf of the
   reader, reveal hidden ink or fly to another occurrence with identical
   symbols. Use only the heading when a row lacks a matching visible pose.
4. **Move across and back.** Keep the paper, tabs and return point fixed
   while the body slides toward Compare and back. Keep each panel's scroll
   position, folds and disclosure choice for the visit. A selected step
   opens directly at its own destination. Closing without choosing reverses
   the overview. Returning from division goes straight to the suspended
   logarithm. Preserve “Continue here” and the existing Back sequence.
5. **Check one exemplar and stop.** Use scoped reader tests and the
   Isolate x browser checks on desktop and narrow phone layouts. Try a
   fast reversal, repeated tab changes, resize, keyboard, Escape, browser
   history, direct entry, reduced motion, both subtraction branches and
   a reading hold. Check exact progress, hold offset and focus, one
   interactive surface, no duplicate visible ink or extra scroll distance.
   Keep later answers concealed and “Your turn” unassisted. The motion
   should be removable without changing destinations or the shared stack.

**Visual decision.** Compare “Why both sides?”, opening Lesson halfway
through the logarithm, and moving to Compare. Can you tell which went
deeper, which showed the whole and which changed perspective? Can you
still return to the same moving x? If the equation competes with the
title, keep only the title. If the overview is harder to follow than the
simple lift, retain the baseline. No new page, global motion rules or
second lesson in this proposal.

##### Review overview motion

23 December 2026 · Candidate for visual judgment. Try these in order,
including on a phone.

1. At [the subtraction result](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=sixteen&p=1),
   tap **Exponential equations**. The title should find the section and
   the equation should shrink into **Cancel the threes**. Try [the same
   equation later](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=restore&p=1).
   Does the second landing make **Undo the division** easy to find?
2. At [the interrupted logarithm](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=0.437),
   press **C**. Only the heading travels. Switch to **Compare** and back
   using the tabs or arrow keys. The contents slide sideways within the
   paper. Try Escape halfway through the opening and check the moving x.
3. Open [the earlier subtraction](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=subtract&p=0.437)
   and follow **both sides**. Does the familiar diagonal lift feel like
   entering a deeper explanation? Which overview was easier to follow,
   the one with two landmarks or the one with the heading alone?

The [local motion](../../../src/tutorial/isolate-x/overview-motion.ts)
measures visible endpoints during navigation. A temporary, inert copy
of the static label or KaTeX carries the eye while both originals are
suppressed. A hidden or clipped destination gets no traveling copy.
The tabs retain two laid-out panels with one interactive at a time.
These costs are local to the reader. No new math player or scroll clock.
Reduced motion goes directly to the chosen view and keeps the precise
reading position. Revisit the [simpler lift](#review-lesson-and-compare)
if the trip draws attention away from the landing.

#### The demo we want

23 December 2026 · After the [overview review](#review-overview-motion)
the author particularly liked the persistence. Keep it. The author
asked for the learner demonstration at three resolutions and added a
goal of impressing Tyler Cowen at Emergent Ventures, seeking funding
and a business partner. The author would welcome Cowen's involvement
in both. The sequence, economics example and partner role below are
assistant proposals. We have no indication of his interest or preferred
role, no costed request and no results from the [newcomer reading](#review-isolate-x).

**Approved direction · 23 December** · Build the one encounter under
**Now** and [review it](#review-pointing). The author endorsed the
roadmap. Later horizons carry no execution, spending or outreach authority.

**The scene to work toward.** Someone stops a changing equation, points
at a mark they cannot name, asks why it moved, follows a short explanation,
sees how the steps fit together and comes back to precisely that mark.
Then they close KP and make the right move on unfamiliar material. The
last act happens outside the interface. It gives the [charter](../strategy.md#quality-and-learning)
an observable test. A successful demonstration of the software and an
observation of learning deserve separate records.

##### Now — point before naming

1. Start at [the logarithm](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=1)
   in the existing *Isolate x* card. Try selecting the small 2, then
   [the moving 2](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=0.437).
   Keep ordinary scrolling sufficient. Offer touch, mouse, keyboard
   and a readable text route. A near miss must leave the reader oriented.
2. Make the first explanation small and local. “The 2 is the base.
   We know the result, 16. We're asking which power of 2 gives it.”
   Show the same 2 in `2^x = 16` and `x = log₂ 16`. Let the reader
   follow it back. Contrast selecting x, the missing exponent. Check
   that selecting a coefficient in the linear problem never gives the
   base explanation. The same printed 2 can have several jobs.
3. Reuse the [score](../../../src/tutorial/isolate-x/score.ts),
   [measured native KaTeX motion](../../../src/tutorial/isolate-x/notation.ts)
   and [reading history](../../../src/tutorial/isolate-x/passage.ts).
   The current score uses the key `base` even for the linear coefficient.
   Resolve meaning by step and occurrence. Test the actual visible ink,
   including the moving material, against that identity. Check the
   [watch inquiry](../../../src/tutorial/running-watch/inquiry.ts)
   and [prior object return](2026-11-27-section-context-return.md)
   before introducing machinery. Keep the explanation authored and
   local. This one inspection is the reversible unit.
4. Close by keyboard, Back or touch. Restore the same occurrence, focus,
   question, progress and reading offset. Test reversal, resize, a small
   phone, reduced motion and unassisted “Your turn”. Preserve the
   existing card, tab motion, math, scroll, disclosure and other lessons.
   Use focused reader tests and the scoped Isolate x browser checks.
   **Stop for visual review.** Can someone who does not know the term
   locate the explanation, return and tell us what the 2 contributes?
   If selecting tiny moving ink is unreliable, test one quiet inspection
   affordance before multiplying targets. No general inspector, glossary,
   chat, saved annotations or new lesson in this first change.

##### Review pointing

First pass at `4fd420c9d`, superseded by [a definition beside the mark](#a-definition-beside-the-mark).

In [Isolate x](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=1),
try the little 2 without telling a reader what it is called. Follow it
back to the power. Close with ×, Escape or Back. Try x. Repeat
[partway through the change](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=0.437).
The original card, question, scroll position and mathematical instant
should return. Are the two marks easy to find? Can the reader explain
what the little 2 still tells us when x moves? Keep that judgment open.

The [local inspection](../../../src/tutorial/isolate-x/inspect.ts)
reuses the score and equation renderer. The two labelled controls
give small targets a second route. [Read as text](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&mode=text#log)
offers the same authored explanations. The [meaning](../../../src/tutorial/isolate-x/pointing.ts)
is specific to this step. No other equation, practice hint or model call
is part of this review. Keep the newcomer reading separate.

##### A definition beside the mark

23 December · The author found the first inspection felt like a separate
tool and approved trying a popup that can grow into a card. Keep the
precise return. Unlike the [fraction tooltip](2026-11-26-fraction-object-comment.md),
this is optional help requested by the reader. Keep the lesson prose in
place and scroll freely. The later attention stops were the [slow trial](2026-11-26-fraction-flow.md).

Use the same two marks, score, KaTeX motion and reader in *Isolate x*.
Remove the visible Inspect row. Hover or focus to identify a mark, click
or tap to keep the explanation near it, then choose to follow it on a
retained sheet. Dismiss the popup on outside interaction or scroll.
Return to the original symbol, time and question. One reversible reader
change with focused phone, keyboard, motion, history and lesson checks.
Stop to judge discoverability and continuity before another caller.

Try [the little 2](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=1)
and [x in motion](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=0.437).
Are the dotted marks discoverable without the old row? On a phone,
tap one and keep reading. On desktop, compare hovering with clicking.
Only **Follow** starts a trace. Check the return with × or Back. The
[popup](../../../src/tutorial/isolate-x/symbol-note.ts) is transient.
The [deeper card](../../../src/tutorial/isolate-x/inspect.ts) retains
the existing shareable address and renders just the logarithm transition
on demand. Opening the address directly leaves the trace paused.

##### From the base to the expression

23 December · The author liked the popup and approved the next experiment
in *Isolate x*. Keep the [popup and card](#a-definition-beside-the-mark).
Let readers change how much of the mathematics they are asking about,
without adding controls to the lesson. Start with the base, the logarithm
operator and the expression including its argument. Preview each extent
on the actual equation, select to change the explanation in place, then
return to the part. Try contextual discovery cues on desktop and touch.

Use the same score, native KaTeX and reader. Only offer the enclosing
levels once the logarithm is present. Keep ordinary scroll, x, the
optional trace and exact return. Check the local example on phone and
desktop with keyboard, pointer, touch and reduced motion. One reversible
change through a visual review. Keep containment distinct from other
relationships. Revisit sibling navigation, multiple memberships such as
matrix rows and columns, and inherited explanations after this example.

At [the logarithm](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=1)
try finding the little 2 without prompting. Select it. Hover across the
three expressions to preview what each includes, then click or tap one.
Right and Up widen the selection. Left and Down narrow it. The words
change on selection while the equation and popup stay still. Does it
become clear what the operator asks and what supplying 16 tells us?
**Follow 2** retains the original detour. Scroll to leave the popup.

The [score](../../../src/tutorial/isolate-x/score.ts) supplies both
the notation and the membership of each group. The [scope control](../../../src/tutorial/isolate-x/log-scope.ts)
measures that occurrence once when pinned. [During the transformation](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=0.437)
the individual marks remain available. Compare the temporary touch cue
with approaching the equation by mouse. Discoverability remains open.

##### Short term — finish one learner encounter

**When the first pointing interaction is readable**, try [Unroll](#three-ways-back)
as a peer view beside Lesson and Compare. Lay out the derivation with
reasons, follow x across lines, fold familiar moves and revisit one
transition. This is the least expensive proposed test of what a structured
reading adds to video. Retain the detour through division as an optional
comparison. A failed strategy must never read as a required step.

**When a real learner wants to ask something else**, let a private
question retain the exact symbol and moment. “Why does dividing make
the exponent smaller?” Can a teacher reopen the intended change and
help the learner sharpen the question? Revisit [attachments](#when-to-revisit-the-other-movements)
then. A personal note, an authored answer and a future tutor response
need distinct provenance. Keep the basic trip usable without a model call.

**When testing transfer**, first observe the present unassisted ending
without coaching or showing the demo technique. Then change one feature
on paper. Try `2^x + 3 = 18` to remove the familiar integer answer.
Can they choose and explain a method even without calculating the logarithm?
Record first attempts, help requested, the learner's own words and what
they can do again later. If they only recognize the animation, revise
the explanation. One observation can change our design. It cannot
establish effectiveness. Keep a short, honest account of where people
get stuck as well as where they succeed.

##### Medium term — prove that the craft accumulates

**When the encounter works**, have another author use the same material
to show why `2³ · 2⁴ = 2⁷`, grouping repeated factors before connecting
the product rule for logarithms to the exponent law. State positive
arguments and a positive base other than one. Connect to a graph when
it explains something the algebra leaves unclear. Reuse an existing
explanation by reference. Make one meaningful revision and show which
uses change. Measure time, repairs, custom code and reader cost. Preserve
the [authoring proof](../roadmap.md#first-product-proof--approved).
Consolidate only what these two examples demonstrate about objects,
occurrences, score projections, navigation, card motion and published
dependencies. If every example still needs hand engineering, report that
constraint before adding a library.

**When a tutor wants a second example**, try `3^x + 7 = 88` with a
prediction, one requested step and a full explanation. Start with one
checked variation, then a bounded generator. Validate the mathematics
and timing before optional model selection of difficulty or explanation.
Revisit the [practice candidates and existing fixtures](#isolate-x).
Later test whether saved questions enable useful review, spaced retrieval
or an adaptive tutor. Keep assessment of confusion, calculation and
transfer separate.

##### A demonstration for Emergent Ventures

**Author's direction, 23 December.** Work here is solely for building
a compelling demo. KP is an LLM-based product and the author will
fully disclose AI assistance with the demo. The author will prepare
the application independently, with no AI assistance. Before returning
to this demo, consult the local audience note at
`docs/project/ev-demo.md.local` if present.

**Independent goal, shared product.** Give Cowen a consequential prediction
to make, an assumption to challenge and a reason to believe that other
people could build on the result. Rehearse first with someone technically
curious who has never used KP. The compact first encounter matters more
than showing the whole stack. This audience can enter through economics
while the algebra-first route stays available to a novice. Keep the
running watch in reserve for depth. Avoid a separate showcase site.

##### One percentage point

**Approved pivot · 23 December.** Park the [nested controls](#from-the-base-to-the-expression).
The author liked the preceding popup and found the hierarchy unintuitive.
Its implementation remains available for comparison. Move the economics
encounter forward so the next decision rests on an integrated explanation.

Build one reversible exemplar at `?view=ftc-tutorial&lesson=one-point`.
Use the shared retained cards, watch plot projection, measured native
KaTeX motion and an authored growth model. First check the model against
independent annual arithmetic. Then connect question, graph, derivation
and counterfactual in one scroll reading. Verify an optional visit to
the existing algebra and a changed assumption with a second reading
assembled from the same material. Show what was authored and reused.
Disclose AI assistance and distinguish a prepared alternate reading
from live generation. Stay local. No paid turns, deployment, outreach,
application work, new editor or generalization beyond this example.
Stop at a visual review after focused math, reader, type, orientation
and phone/desktop browser checks. Keep the original lessons accessible.

**A proposed 90-second live encounter.** In a toy model, two economies
start at the same real output per person. One grows at 2% annually, the
other at 3%. Can a one-percentage-point edge give the second twice the
output per person of the first within a lifetime? Ask for an estimate.

- **First 20 seconds.** Show the two paths, then compare their ratio.
  Point at the gap. Make the denominator and the meaning of “twice”
  clear. Neither a percentage-point difference nor the faster economy's
  own doubling time answers the question.
- **Next 35 seconds.** Follow the same quantity from the graph into
  `(1.03 / 1.02)^t = 2`. The ratio is the base. The 2 is the target
  this time. Open the familiar algebra explanation if needed, then return.
  The threshold is about 71.05 years under fractional interpolation.
  At annual observations the ratio is 1.9991 after 71 years and 2.0187
  after 72. Keep the distinction visible on inspection.
- **Last 35 seconds.** Let the visitor end the advantage after ten years.
  Ask what disappears. Both now grow at 2%. The relative lead stays
  near 10.25% while the absolute gap keeps growing. Switch between
  levels and ratios to see why both statements hold. Ask for a prediction
  under another duration before revealing the result. No empirical
  forecast or policy claim is implied.

###### Review One percentage point

**Local candidate · 23 December.** [Start here](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=one-point).
Give a newcomer just the instruction to scroll. Pause at ten years and
ask for a prediction. At the end ask them to describe what happens when
both countries grow at 2%. Listen for the difference between a fixed
percentage lead and a widening dollar gap. Record where the explanation
first needed a narrator. A working interaction alone cannot settle this.

- [Pause during the logarithm](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=one-point&cue=log&p=0.437).
  Open “logarithm” and close the example with Escape or ×. Does the
  smaller example help you see why the target here is 2 and the base is r?
  The same sheet should still hold the exponent in transit.
- [Change the duration](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=one-point&cue=try).
  Compare ten and twenty years in both units. Scroll down to match
  the chosen duration to the exponent. Try doubling the common income.
  Which part of your prediction survives?
- [Read the shorter version](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=one-point&route=graphs).
  Eight of the fourteen steps remain. The annual comparison introduces
  the threshold directly. Check whether this is a better first encounter.

The authored model, sequence, words, projections and transition choices
live in `src/tutorial/one-point/`. The graph uses the watch’s Graph2D
projection. The stack, measured equation surfaces and logarithm motion
are reused. The detour takes its actual algebra from *Isolate x* with
a new explanation connecting x to t. The text route and the shorter
reading use the same source. The browser computes the variations.
AI assisted development. There is no live generation or evidence yet
of learning, production cost at scale or readiness for release.
Roll back the encounter independently by removing its bootstrap route.
Keep both existing lessons and the checked model. Review this one first.

**When this becomes a candidate for external review**, first check that
an unprompted visitor can explain what changed. Then show the author
changing one assumption or explanation once and trace its consequences
in the graph, symbols, reference and practice. Show a real measured reuse
cost, including any manual intervention. If the tour needs a narrator,
shorten it. If the second example is still costly, make that the next
experiment. Prepare a reliable direct link and a clearly labeled fallback
recording only under separate release approval.

**When deciding what support to pursue**, separate three outcomes.

1. A grant could buy a finite pilot with an instructor, a second author
   and learners returning to a new problem. Cost the work, name what
   would be learned and decide what result would change the plan.
2. Explore whether Cowen wants a direct strategic role. A concrete
   alternative is an introduction to a hands-on nonprofit operating
   partner who can recruit educators, develop distribution and raise
   support. Test a collaboration on one pilot before resolving roles.
   Keep recruiting independently. A grant is distinct from a partnership.
3. Track educational value, voluntary repeat use, production economics
   and sustainability separately, as the [relational learning handoff](../inbox/kinetic_press_relational_learning_codex_handoff.md#34-positioning-without-unsupported-exclusivity)
   advises. Use permissioned evidence. No public learner records.

[Mercatus](https://www.mercatus.org/emergent-ventures) describes a
fellowship and grant program interested in original ideas that can scale.
[Cowen's 54th cohort](https://marginalrevolution.com/marginalrevolution/2026/05/emergent-ventures-winners-54th-cohort.html)
includes math education and economics video projects. That makes the
category plausible. It tells us little about his response to KP.
The program currently limits AI use on applications to proofreading.
Keep this internal product plan separate. The applicant must independently
prepare the application and recheck current rules before submission.
No application, contact, publication or partner commitment is implied.

##### When to revisit the other movements

- **When adding another peer view**, try a glossary, an unrolled
  derivation alongside its animation, symbolic and graphical views, two
  worked examples or alternative explanations. Does shifting within the
  same frame preserve the point of comparison? Revisit [three ways back](#three-ways-back).
- **When settings, inspection or editing return**, compare a right-hand
  drawer with shifting the current contents slightly to make room. On a
  phone, can tools fill the card and still make the target clear? For
  editing, revisit the [indirect buffer beside its running result](2026-11-24-focused-buffer-next-step-review.md).
  Can the author retain the playhead and draft? The [rejected workspace
  overlay](2026-11-25-overlay-chat.md) remains retired.
- **When a learner first asks about a selected symbol**, revisit the
  [promise of pointing](../strategy.md#three-promises-to-a-reader).
  Select the exponent mid-motion and ask “Why did this become that?”
  Can a person and a machine recover the card, object occurrences, exact
  time, representation and, where available, the reasoning that led there?
  Try the same attachment for a note, bookmark or flashcard. Can a reader
  find the mark again without distracting someone just scrolling?
- **Before sharing a motion rule**, try the same definition reached from
  a second context. Can the relationship change while the source stays
  shared and the two visits keep independent return points?

#### Return cues for other organizations

- **When testing the first outline**, use the [motion proposal](#first-motion-proposal-for-isolate-x)
  to judge the earlier idea of shrinking an equation into the outline
  and expanding it at the destination. Consider a persistent desktop pane only if repeated opening
  interrupts reading. Try keyboard sibling jumps, branch folding, search,
  bookmarks and zoom from journey to lesson, section, beat, derivation
  and object. A phone should still need only the existing card.
- **When someone remembers a picture or a step better than a title**,
  compare a storyboard of static representative poses with a complete
  aligned derivation. Can one line replay its reason and return? Reuse
  the [lightweight reference collection](2026-11-27-studio-reference-collection.md)
  principle. Keep inactive scenes static. Let a remixed lesson regenerate
  its views after insertion, removal or reordering. Check the same
  passage in [two reading orders](2026-12-18-connected-notebooks.md).
- **When a reader points to an unfamiliar sign**, extend Identify to a
  two-way notation table. Select a row to locate its occurrences and
  select a mark to find its row. In the fundamental theorem distinguish
  the fixed lower bound a, variable upper bound x, bound variable t,
  integrand f(t), differential dt and operator d/dx. Animate a consistent
  renaming of t and explain why changing only one free x differs. Can
  the reader find first use, units, current value and assumptions?
- **When a term recurs in another lesson**, widen scope from expression
  to explanation, lesson, chapter, curriculum and personal study. Can a
  living glossary follow the derivative from slope and physical rate to
  a limit, local linear approximation, linear map and optimization, with
  each interpretation linked to an example and its introduction? Keep
  unrelated uses of λ for an eigenvalue, multiplier, rate or wavelength
  separate. Distinguish declared definitions and relationships from
  model suggestions. Never make visual similarity the authority.
- **When several rules share a common structure**, try a table of
  functions, derivatives and antiderivatives. Can the arrangement reveal
  the sine and cosine cycle, the special power −1, or the missing constant
  after differentiating and integrating? Let cells open derivations,
  animate correspondences across rows, graph a column or isolate the
  exceptions. Try trig identities, distributions, matrix decompositions,
  coordinate systems, algorithms or physical and economic models only
  when the comparison earns its place.
- **When designing retrieval practice**, hide a cell, column or step.
  Ask for a definition, missing expression, reason, counterexample,
  prediction, distinction or reconstruction. Can a spaced review reopen
  the surrounding argument and then return to the question? Test whether
  moving from a guided sequence to simultaneous comparison, then back
  into a new application, changes what a learner can recognize unaided.
- **When two views need the same search or actions**, revisit the
  [row abstraction](2026-11-25-row-picker.md) from the Spindle, Dired
  and Org Agenda discussion. Could one query over scoped objects and
  relationships support different groupings, rich display, aliases,
  facets, actions and exact links for outlines, glossaries, reference
  tables, search, chat and cards? Test it before extracting shared
  machinery. The first reader should not import the workbench.

### Review section changes in Isolate x

**Approved trial · 23 December 2026 · `run-contract.kp.algebra-sections-20261223`.**
The author preferred the smoother exchanges. Some marks still seemed
instantaneous and new instructions ran straight into new mathematics.
Borrow two things from slideshows. Build a sequence in reading order.
Give the learner a moment to recognize when the task changes.

1. [Return to the first equation](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=original&p=1).
   Scroll until the two equations are visible. Can you tell which role
   changed? [Pause with both labels](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=raise&p=1),
   then watch the lower equation stay put. The title settles above the
   next explanation. Is there enough time to read before subtracting?
2. [Build the product](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=count&p=0).
   Scroll in both directions. Can you count the factors without having
   to follow the dots separately? Continue to the power notation.
3. [Finish the check](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=check-four&p=1).
   The old equation leaves before [Your turn](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=predict&p=0.5)
   takes the stage. The new problem arrives before the prompt. Can you
   identify which question is yours without being given a solving hint?

The [score](../../../src/tutorial/isolate-x/score.ts) supplies ordered
factors and section intent. The [clock](../../../src/tutorial/isolate-x/clock.ts)
gives a factor and its leading sign one entrance and gives a rebuilt
relation room to leave and return. Longer products get more scroll
distance. A fast gesture can still skip intermediate frames. The
[section treatment](../../../src/tutorial/isolate-x/sections.ts) retains
the heading and a separately identified reference on the existing card.
The [text reading](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&mode=text#raise)
keeps the headings and the comparison.

Review this as one reversible algebra change. Preserve the original math,
native endpoints, reader controls, detour and watch. Confirm the reading
with a newcomer before extending the lesson. Before sharing the treatment,
test another structure, such as a sum of compound terms. A heading could
later be the same destination in a table of contents or a bookmark.

### Review continuity in Isolate x

**Approved trial · 23 December 2026 · `run-contract.kp.algebra-continuity-20261223`.**
The author liked the algebra lesson and found the sudden exchanges
jarring. Try [visual continuity by default](../principles/motif-composition-contracts.md#visual-continuity-by-default-meaningful-motion-by-design)
in this one score. Preserve the reader, its typography, the mathematics,
the existing paths for the base and exponent, and the scroll distances.

1. [Start with the factor](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=factor).
   Scroll until the next paragraph comes in. Stop, then reverse.
   Can you follow the explanation while the equation stays put?
2. [Pause at the subtraction](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=twice&p=0.28).
   Follow 19 − 3 into 16 before the left side closes up. Compare
   [the fraction](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=eight&p=0.28).
   Can you read the answer without mistaking the outgoing ink for another term?
3. The first trial exchanged two full equations at once. The
   [section trial](#review-section-changes-in-isolate-x) separates them
   so the learner can recognize the switch to independent work.

Review before reusing. The rollback unit is the algebra exchange and
its scoped card styles. Leave the watch alone. If these transitions feel
quiet, test a different caller before extracting a default. Revisit a
check for undeclared cuts then. Continue with the newcomer review below.

### Review Isolate x

Start with [the two equations](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x).
Ask a newcomer to scroll through once. Give them time to decide what
they would do on the last card. Ask “What would you do first, and why?”
and “What did you see change between the first two problems?” Listen for
what the motion clarified or obscured before explaining our intention.
Someone comfortable with linear equations can [start at the exponent](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=power).

For a closer review, reverse through [the change of problem](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=raise&p=0.5).
Try [both sides during subtraction](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=subtract&p=0.65).
Return by ×, Escape or Back. The link, equation and unfinished operation
should be where you left them. Compare the [logarithm](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&cue=log&p=1)
with the [text reading](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=isolate-x&mode=text).

The [existing host](../../../src/bootstrap.ts) selects the watch or algebra.
Both use [the same card stack](../../../src/tutorial/reading-cards/stack.ts),
[paper and typography](../../../src/tutorial/reading-cards/reader.css)
and [measured KaTeX stage](../../../src/tutorial/reading-cards/native.ts).
The [algebra score](../../../src/tutorial/isolate-x/score.ts) supplies both
readings and owns the contrast, checks and prediction. Its [motion](../../../src/tutorial/isolate-x/notation.ts)
keeps a base and exponent identifiable as they trade places. The separate
fixed natural-log example solves a different problem. Remove the algebra
binding independently of the shared watch reader.

When testing future symbol motion, stop midway as well as at each endpoint.
The first subtraction briefly left only the left operand, and a direct
swap of base and exponent collided. The revised subtraction carries the
result beside the equals sign. The inverse reading gives each symbol a
separate path. Chromium also rounded the ascent and descent of script
glyphs separately. The compositor checks both line boxes against canvas
metrics before accepting the font ratio in that case.

Run `npm run visual:running-watch -- --grep 'isolate-x|essay'` for this
comparison. Browser checks cannot tell us whether the learner can choose
an operation independently. Return to [practice](#isolate-x) after that review.

### What the first encounter should accomplish

**“Oh. I wish I’d had this in school.”** The assistant suggested this
reaction and the author identified it as the most important goal right
now. Keep it out of the demo and the interview. We want to hear in a
viewer's own words which old difficulty has just become easier.

The author found the [retained watch](#follow-a-claim-into-a-retained-card)
much more continuous. It beautifully shows how far KP could go. A newcomer
struggled to follow it, and the author judges its conceptual density to
obscure KP's value on first contact. A simple symbolic rearrangement
produced the clearest immediate recognition the author recalls from
someone with a similar background. We do not know the exact rearrangement,
the point where the watch lost the reader or whether either experience
generalizes. Keep the watch as the demonstration of depth.

The author's hypothesis is that algebra is a widely recognized difficulty.
An expert sees a reversible operation between two lines. A beginner may
only see that the symbols changed places. Make that missing operation
perceptible before introducing a second representation. This gives
[one thought at a time](#one-thought-at-a-time) a concrete first test.

### Isolate x

**Revision during discussion, 23 December.** The author prefers a direct
statement of the foundational skill. “Where did the three go?” names a
possible confusion for us to watch for. It should not be the opening
pitch. Save more synthetic storytelling for a reader who wants the
connections. The author suspects exponents and logs may be where familiar
algebra first becomes opaque. The starting point remains open. The aim
is to demonstrate value at different levels of fluency.

**Recommended example.** Try one short contrast, shown
sequentially. “Our goal is to isolate x. That means getting x alone on
one side of the equation.” In `2x + 3 = 19` subtract three on both sides,
then divide by two. Verify eight. Return to the starting line and raise
the x to form a *new problem*, `2^x + 3 = 19`. Make the change of problem
explicit. Subtraction still works. At `2^x = 16`, division would give
`2^(x−1) = 8`, leaving x in the exponent. Four factors of two give
sixteen. Read `x = log₂ 16 = 4` as naming the exponent. Let a fluent
viewer enter at the second problem. Can a first-time viewer explain
why the second move changed? Review this contrast before adding
graphs, further examples or a practice system.

**When testing the value of practice**, try one fresh variation before
promising instant generation. Change one feature at a time, allow a
prediction and reveal only the requested step. Check every operation,
the original equation, visual continuity and time to first playable
frame on a phone. The [generated examples](../../../src/semantic/generated-algebra-tutorial-fixture.ts)
include parameterized linear solves and integer exponent exercises.
The [log adapter](../../../src/animation/log-exponent-adapter.ts) uses a
fixed example. These do not establish instant arbitrary animated solves.
When a reader sees the exponent by inspection, try `2^x + 3 = 18`.
Now `x = log₂ 15 ≈ 3.907`. Only then consider a graph and the natural-log
derivation. When a learner wants more practice, revisit “Another example”,
“Try one yourself” and “Show a harder version” inside the same card.
Try `3^(x+2) = 81`, `5^(2x−1) = 125` and `4^(x+1) = 20`. Test whether
local generation can supply checked moves while an optional assistant
selects difficulty and explains a misconception. No practice system
or model call is part of the first showing.

### Original fractional candidate for comparison

Earlier proposal retained as an alternative if the opening contrast
proves too demanding. Its reader is evidence for the operations.
The [card decision](#one-card-design-across-lessons) governs presentation.

1. **State the goal.** Show `x/2 + 3 = 7` and explain that we want
   x alone on one side. Let the reader scroll immediately. No introduction to KP,
   mode choice, graph or required detour. Aim for a recognizable insight
   in the first thirty seconds at the viewer's pace. Use the
   [fractional teaching brief](../authoring/fractional-equation-teaching-brief.md)
   and [checked reading](2026-11-09-fractional-reading.md). This was the
   assistant's initial proxy for the remembered demo. The fraction
   adds one prerequisite but the existing six operations let us test the
   teaching quickly.
2. **Expose the usually omitted line.** Keep the original three still.
   Show matching subtractions, `x/2 + 3 − 3 = 7 − 3`. Hold long enough
   to see where each three came from. Cancel the left pair, leave
   `x/2 = 7 − 3` readable, then simplify to `x/2 = 4`. Scrub back to
   see why the shorthand works. Never suggest that crossing the equals
   sign changes a number's sign.
3. **Hand the move to the reader.** “If half is four, what is the
   whole?” Double both sides, settle at eight and check it in the original
   sentence. Give an optional inline “why both sides?” at the subtraction.
   Equal quantities stay equal and adding three back recovers the original
   condition. A return should uncover the precise interrupted line.
   The entire main path must work on scroll alone.
4. **Return to ordinary algebra.** Set the familiar abbreviated lines
   next to one another after the motion. Offer `x/3 + 2 = 6` without
   highlights or an answer cue. Ask for the first move and its reason.
   Accept any justified reversible route, including tripling both
   complete sides. No quiz system.
5. **Stop at one working example.** Use the existing fractional reader,
   semantic operation IDs and native KaTeX compositor. Confirm the visible
   host and asset before editing. Keep previous versions, the watch and
   default reader intact. Make this one reversible reading. Report any
   missing motion or return capability explicitly. Check native endpoints,
   forward and reverse motion, interruption, exact return, readable static
   and reduced-motion states and a narrow phone viewport. Review with the
   author before extending the approach.

For a first viewing, give only the instruction to scroll. Observe where
the viewer pauses. Ask “What happened to the three?” and “Was there a
step you wish you could have seen like this before?” Ask the latter only
after an open invitation to describe the experience. Record spontaneous
recognition separately from prompted preference and from explaining a new
case. A correct eight alone tells us little. Later, compare motion with
the same ordinary lines shown first to fresh viewers. No claim about
learning or the size of the audience follows from a single showing.

### Where to return after the first showing

* **If the fraction itself gets in the way**, try `3(x+2)=15`. Divide
  first, rewind, then distribute and compare effort. Both paths reach
  three. If the whole-side rule is unclear, revisit doubling the original
  fraction equation first. Leaving the added three untouched gives eleven,
  which fails substitution. The [earlier distribution work](2026-10-13-rich-algebra-authoring-test.md)
  is a precedent, not certification of the new equation.
* **When the first move lands**, return to the author's exponents and
  logarithms idea. The assistant's “Where is the x?” keeps the symbols
  almost identical. Compare `2x=8`, `x²=8` and `2^x=8`. Follow the
  unknown as factor, base and exponent. Undo with division, roots and
  logarithms. Expand the square into a product before showing a square
  of area eight. Length is positive, while the real equation has both
  signs. Unfold eight into three twos, then track base, result and
  exponent between `2³=8` and `log₂ 8=3`. End with a compact comparison.
  Can the viewer predict which question a change in position asks?
* **When the viewer understands three doublings**, change eight to seven.
  Four and eight bound the answer between two and three. Now earn the
  graph by needing a fractional input. Follow the horizontal line at
  seven to the curve and down to `log₂ 7 ≈ 2.807`. Return to roots by
  combining two half powers, `2^(1/2) × 2^(1/2) = 2`. Ask what number
  times itself gives two. Explore negatives and reciprocals, inverse
  functions, calculator change of base, growth and compound interest
  only when the reader asks the corresponding question. The existing
  [log example](../../../src/architecture/log-exponent-exemplar-contract.ts)
  uses natural logs and the power law. Verify direct rearrangement separately.
* **When geometry needs its own showcase**, try “Why do circles produce
  waves?” Follow [circle coordinates](2026-11-27-circle-trig.md) through
  the right triangle, `x²+y²=1`, `cos²θ+sin²θ=1` and the periodic graphs.
  Can the viewer identify the same length through all these changes?
  **When revisiting the watch**, locate the first lost inference among
  speed, accumulation, area, moving windows and comparison. Test it in
  isolation before deciding what to simplify.
* **When extending beyond two lessons**, revisit the
  [card decision](#one-card-design-across-lessons). Can the same passage
  be a root, a child and an exact return destination?
  Keep shared authored identity, prose, objects, choreography and references
  separate from presentation and each visit's playhead, history and
  preferences. Test one source as an inline reading, standalone lesson,
  reference, static derivation, flashcard, chat or notebook. An eigenvector
  → matrix product → dot product → projection detour could pressure-test
  opening independently, bookmarking an instant, scheduling, requesting
  examples, inspecting dependencies, deriving, embedding or making a
  retrieval exercise. Defer a general framework.

## One thought at a time

**One thought at a time, with as much context as the thought requires.**
The reader could follow moving pieces and still lose the reason for
looking at them. A short caption can ask the reader to supply an entire
argument. In the watch, the unexplained jump is from falling average speed
to a rectangle. A longer paragraph can make that jump easier.

**Write the essay first.** Aim for the precision and pleasure of a
mathematical essayist, the empathy of a tutor and the pacing of guided
discovery. Let a genuine question organize the journey. Use statements to
carry the reasoning. Leave room for a prediction when the reader has the
evidence to make one. Read the prose continuously without the stage. Where
would someone have to invent a missing “because”?

**Earn the notation.** Establish what the reader needs to work out. When
changing representations, name what stays the same, why the new form is
valid and what becomes easier to see. A word, a symbol and a shape can
denote the same quantity while looking unrelated to a beginner. Preserve a
way back from each to the reasoning that gave it meaning.

**Vary the detail locally.** A reader fluent in integration may be new to
moving averages. Someone who understands a watch may have never read a
speed graph. Keep indispensable reasoning in the main passage. Let readers
expand a particular step and then recognize its compressed form again.
Separate familiarity from rigor. A compact statement still owes the reader
its assumptions.

**What to revisit later.** Keep mathematical objects and relationships,
authored explanations and demonstrations, and the journey selected for a
particular reader distinct. An author or model could eventually choose a
reference formula, a reminder, an intuition, a worked explanation or a
derivation from first principles for each relationship. Use these options
selectively. Try unrolling
the same prose as an essay, retaining a premise while its consequence
appears, or revisiting a single unit cancellation. A sign of fluency would
be the ability to reconstruct a relationship from a compact expression,
then use it as one step in a larger argument.

## One explanation at two resolutions

### Try the two readings

[Read the watch from the beginning](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay).
First, just scroll. At the first rectangle, do you know why a question
about average speed has become a question about distance? At the end of
the cancellation the opening graph returns. What can you see in it now?

[Return to the shaded minute](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=1).
Choose **Why area?** and scroll. Follow the height and width into the
product. Watch the seconds cancel. The bands along the curve show the
gap between the lower and upper estimates. Choose **Back to the minute**
or press Escape. Does the next second make more sense?

* [Open the explanation during a change](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437).
  Select **Why area?** here, then go back. The partly shaded area and
  its sentence should still be there. A fresh link to the excursion
  starts its explanation from the beginning.
* [Read without motion](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&mode=text&attention=essay).
  Expand **Why area?** in the essay. Compare the bounds calculated with
  four and 128 intervals. Read the argument straight through.
* [Compare the short captions](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=cinema).
  Where does additional prose support the thought? Where does it slow you down?

The [shared prose](../../../src/tutorial/running-watch/essay-copy.ts)
feeds the moving and text readings. The [closer look](../../../src/tutorial/running-watch/closer.ts)
borrows the watch’s plot and measured KaTeX compositor. The original
cue stays fixed during the excursion. The return includes the offset
within the cue, which distinguishes reading a premise from acting on it.
The [rectangles](../../../src/tutorial/running-watch/essay-strips.ts)
use the run’s interval extrema. Their displayed bounds round outwards.
Check this exemplar with `npm run visual:running-watch -- --grep essay`.

### Scope of this experiment

**Approved through visual review.** Test one correspondence in the first bracket
of the [cinematic watch](#bring-the-strips-together). Can a reader see
why comparing areas answers a question about average speed, open that
reasoning if needed and return knowing which two seconds to compare?

### The main reading

Assume familiarity with multiplication, rectangles and ordinary graphs.
Introduce calculus through the predicament. This draft sets the intended
level of detail.

> You're speeding up. You've even overtaken your average speed for the
> last minute. Yet that average is still falling.
>
> Your watch divides the distance you ran in the last minute by sixty
> seconds. The sixty stays the same. So the watch must be counting less
> distance, even as you keep running forward.
>
> We can see that distance on a graph of speed against time. Over a short
> interval when your speed barely changes, speed times time gives a close
> estimate of the distance you ran. On the graph that's the height of a
> narrow rectangle times its width.
>
> Each rectangle gives us a little distance. As we make the intervals
> shorter, the rectangles fit the curve more closely. Their areas add up
> to a better and better estimate of the distance you ran. In the limit,
> the area under the curve gives the distance exactly.
>
> Now let one second pass. Your watch gains the distance you just ran.
> To keep exactly sixty seconds, it also drops the distance you ran in
> the oldest second. The other fifty-nine seconds count both times.

Show the fixed denominator before drawing the area. Take one narrow strip
back into the minute. Keep the two edges coming together before the
numbers appear. Name the change in counted distance before introducing
ΔD. Bring the reader back to the opening puzzle. You're running faster
than a moment ago, but slower than a minute ago. Distinguish comparing
two full seconds by distance from comparing instantaneous speeds at the
edges later in the lesson.

### The optional closer look

At the shaded minute, offer **Why area?** through the existing inspection
affordance. Scrolling alone continues the argument. The closer look uses
the same bracket and a single line of reasoning.

1. Use the existing steady run. At three metres per second you cover
   six metres in two seconds. Identify width as elapsed time and height as speed.
2. Put the same factors into the multiplication. Follow seconds and
   metres per second into metres. The axes supply the units of the area.
3. Return to the actual speed curve. Contrast the exact steady rectangle
   with a rectangular estimate on a changing interval. Show a finer
   partition approaching the same shaded minute for this continuous run.
   Use the slowest and fastest speeds in each interval to bound the true
   distance. Refinement closes the gap between the two totals.
4. Restore the exact parent moment and its sentence. The next second
   now changes an area whose meaning the reader can explain.

Both readings refer to the same time bounds, speed, units and distance.
Use the existing steady example once in the expansion. Preserve old
links to the rectangle and all earlier readings. Keep the true curved
strips for the final comparison. Never substitute a rectangular estimate
for the model's measured distance.

### Delivery and decision

1. **Connect the argument.** Start with the [text reading](../../../src/tutorial/running-watch/text.ts)
   and the [current captions](../../../src/tutorial/running-watch/cinema.ts).
   Write one continuous passage through the first return. Bind its
   premises and consequences to existing cues. Read it without motion,
   check the mathematics and try it with the existing comparison before
   adding detail. The main risk is losing the thread again on small screens.
2. **Open one correspondence.** Once the short reading stands alone, add
   the optional sequence and a reversible return. Preserve cue, progress,
   position within the cue, keyboard focus and the next action. Support
   Back, Escape, reduced motion and a readable text equivalent. Check an
   interruption, reversal and resize. The main risk is a detour that loses
   the original purpose or silently moves the watch.

Use the current FTC running-watch [host](../../../src/tutorial/running-watch/entry.ts),
[score](../../../src/tutorial/running-watch/score.ts), [run model](../../../src/tutorial/ftc-running-watch.ts),
measured SVG graph, native KaTeX and document scroll clock. Keep changes
local to the watch. Preserve the existing comparison as the control, text
and evidence URLs, later passages, and a single composition across widths.
No split view, forced interaction, new site, global difficulty control,
adaptive engine, new visual system or catalog migration.

Use a scoped Theseus contract. Commit the connected
reading and optional expansion separately with their checks. The second
can be removed while keeping the first. Allow local prose, measurement,
history and accessibility repairs. Run `npm run test:running-watch` and
`npm run typecheck:running-watch` at each boundary, then focused
`npm run visual:running-watch` checks on phone and desktop widths and
Firefox return behavior. Validate Theseus and orientation at handoff.
One browser worker. Estimate one to two hours, capped at three including
the final 30 minutes for verification and backup. Stop earlier on missing
authority, an unsupported motion or a required shared architectural change.

Stop at one human review. Read straight through, then revisit the area
and open the explanation. Does the short version feel complete? Does the
longer version reveal why area has units of distance? On returning, can
you explain what the watch will forget and why it matters? A browser
test can verify position and focus. Those judgments need a reader.
Require separate approval and a different example before sharing a mechanism.

## Captions and stacked cards

**Selected · A, prose above** · 19 December 2026. After trying
[the two readings](#try-the-two-readings) and the placement comparison,
the author chose top text. Keep the comparison links for reference.
The first checkpoint belongs to `run-contract.kp.watch-placement-20261219`.
This is one reader's preference. The choice leaves open whether a
persistent question helps in a longer argument.

Start at the same partially shaded minute in each reading. First read the
paragraph, then let the new second enter and the oldest one leave. Where
do your eyes go when the prose changes? Try going back to **Why area?**
and returning to the interrupted shading.

* [A · Prose above](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437)
* [B · Caption below](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=caption&cue=minute&p=0.437)
* [C · Question above and caption below](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=hybrid&cue=minute&p=0.437)

The caption stays below the space reserved for the equation. Does that
separation help you anticipate where to read, or make the words feel
detached from the graph? For the full argument, start at
[A](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay),
[B](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=caption)
or [C](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=hybrid).

The author found the fuller reading much easier to follow. Two questions
motivated this comparison. Does the prose read more naturally above the picture, like
a title, or below, like a caption? Could explanations open as stacked
cards, letting readers go several levels deep and close them in order
without losing their place?

The design hypothesis is that **scrolling advances the argument, depth
explains a step, and returning lets the reader use that step**. Keep
the ordinary reading complete for someone who only scrolls. The reader
who needs another reason should be able to recover both the precise
moment and the question that made it matter. See the
[three promises](../strategy.md#three-promises-to-a-reader).

### First compare prose placement

1. Keep the [running watch](#try-the-two-readings) as the sole exemplar.
   Compare the same passage from the fixed sixty seconds through the
   rectangle, shaded minute, two exchanged seconds and cancellation of C.
   Use the [existing host](../../../src/tutorial/running-watch/entry.ts),
   [essay](../../../src/tutorial/running-watch/essay.ts), shared copy,
   watch score and run model. Keep the measured SVG, native KaTeX, scroll
   distances, timing, plot size and optional **Why area?** unchanged.
   Use review links to the same bracket. Keep the default as the control.
2. Compare **above** and **below** first. Above invites the reader to
   read, then look for evidence. Below may let the eye stay with a
   familiar graph, but the reader could miss the sentence that explains
   what to look for. In both, introduce the thought before the action and
   keep it available through the result. Position and timing are separate
   choices. Preserve one substantial thought at a time and a stable graph.
3. Try a **hybrid** separately. Hold the watch's opening question above
   the graph for the whole argument, with the changing paragraph below.
   This adds a memory cue, so it tests more than position. The question
   lasts across many thoughts, the paragraph for one thought, and a
   local label for one movement. Drop the extra line if it competes for
   attention, crowds a phone or makes the reader scan three places.
4. Check the same moments at phone and desktop widths, including reverse,
   reduced motion, text reading and the existing detour. Use focused
   running-watch tests, typecheck and single-worker browser checks.
   Keep the variants removable independently of the authored score.
   Stop for **reader judgment**. Can you say why the rectangle appears,
   notice which second leaves without hunting for new prose, and explain
   the falling average when the first graph returns? Record where you
   had to look twice. Prefer the simpler reading in a tie.

### Follow a claim into a retained card

**Approved for the watch** · 19 December 2026 · Author and assistant
discussion after [centering the cards](#center-the-cards-and-show-the-way-back).
The author saw snaps in the diagonal stack, wanted the actual HTML to
persist and wanted to encounter an explanation while reading the claim.
Looking down for a separate question adds competition on the stage.
The previous single plate saved resources but repainted each parent.
The hypothesis is that uncovering the same paper will feel continuous.
The perceived cause of the snaps has yet to be isolated.

**Plan and review.** Start at the [partly shaded minute](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437).
Use only the top-prose running watch in the FTC reader.

1. Retain the actual paragraph, SVG and KaTeX of each suspended reading.
   Mount children on demand, keep only the front interactive and running,
   and let the motion reverse if interrupted. Preserve the diagonal,
   centered rest, parent question and ×. The cost is more mounted content.
2. Underline the inference where a reader might hesitate. Prefer the
   claim that area measures distance to the bare noun “area”. Enter the
   cancellation from the units in the multiplication. Use one quiet cue.
   Put the named return with the conclusion. Preserve accessible text,
   Back, Escape, direct links and one native scroll owner.
3. The author suggested equal halves with prose above and evidence below.
   Try bringing them toward the middle, leaving spare space outside.
   Strict centering in each half could leave a short sentence too far
   from the diagram. Hold the coordinate system steady as copy changes.
4. Separately try showing less. Lead from the two columns to the product,
   keep the handoff visible, allow the seconds to cancel and bring the
   six metres back into the rectangle. Remove competing marks before
   reducing label size. Keep this last treatment independently reversible.

Check the identity of suspended elements, both exact returns, interruption,
resize, reduced motion, keyboard use and narrow screens. Review the two
changes together before extending to any other lesson. Can a reader
recognize where to enter, keep sight of the evidence and recover the
interrupted thought? The review cannot establish learning efficacy.

**Try the candidate.** Follow “the area under the curve gives the
distance” and then “The seconds cancel” during multiplication. Or
[open the two columns directly](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437#why-seconds).
Scroll until the product stands alone. Do you follow the seconds as
they cancel? Do the two three-metre labels explain where the six came
from? Follow the two return links, once at the end and once using ×
midway. The exact interrupted product belongs to a visit from the
parent. A fresh link goes back to the explanation of units.

The watch retains at most three sheets including the original minute.
Each additional sheet mounts one measurement equation and a small SVG
on first use. The exercise shares the document clock and existing
renderer. The child's diagram omits the axes, keeping the original
width of each second. Reduced motion switches directly between states.
Compare against `e274b2219` to isolate the simpler diagram and lifted
product from the changes to reading and navigation.

**When linking a symbol**, revisit [Identify](#three-ways-back). Could the
same reference lead from prose and the corresponding occurrence in the
graph? Compare an underline with a small sheet mark. Delay distinct
treatments for definitions, inferences, derivations, alternative views,
inspection and applications until readers need to distinguish them.

**Revisited on 23 December** in the [card decision](#one-card-design-across-lessons).
When another projection needs this, test whether passage, moment, prose,
stage, inline reference, stack and return suffice for a textbook, generated
tutorial, reference or flashcard. Follow the [reference direction](../decisions/2026-11-26-compact-question-led-vignettes.md).
Measure retained memory before choosing a policy for deeper ancestors.
Could expensive resources be released while retaining HTML and place?
Keep unopened descendants unmounted. No general stack API in this trial.

### Center the cards and show the way back

**Approved for one watch review** · 19 December 2026 ·
`run-contract.kp.watch-paper-20261219`. The [diagonal lift](#lift-a-card-and-return)
helped. The author still had to infer which questions opened cards, when a
card had finished and how to return. Opening a question creates an
expectation of return. The last sentence should give the reader something
to take back to the interrupted argument.

Start at the [partly shaded minute](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437).
Look for two small sheets beside **Why area?**. Open it, scroll until
the rectangle's factors meet and choose **Why do the seconds cancel?**

* The older sheet moves up and left. The new one separates down and
  right, then settles in the same central position. Can you keep your
  eyes on the rectangle? Both cards reserve the same space for prose,
  graph and controls. On short phones the parent question takes priority
  over perfect centering. With reduced motion, go straight to the result.
* A down arrow invites more scrolling. A question offers another layer.
  At six metres the closing sentence names what the rectangle measured.
  **Return to the rectangle** takes you to the interrupted multiplication.
  The first card ends by connecting the bounds to the shaded minute.
  Scroll back to reconsider either ending. Reaching it never closes it.
* Try the corner **×** halfway through. Like the parent question,
  Escape and Back, it returns one level. Can you recognize both the
  question and the precise point where you left off?

Keep this reversible as a single change to the watch cards. Preserve
the single live graph, existing clock, text reading and deep links.
Judge the timing and cues here before trying another lesson. When
inspection starts at a symbol, revisit attaching the sheet cue to that
occurrence on focus and returning emphasis there. If the first lift feels
disconnected, try giving the original bracket a paper surface during
the excursion and letting it dissolve on the last return.

### Lift a card and return

**Approved for the watch only** · 19 December 2026 ·
`run-contract.kp.watch-lift-20261219`. The author wanted a slight diagonal
stagger and a small popup on phones too. Keep the [two returns](#then-test-a-return-through-two-levels).
Older sheets recede into the left gutter. The front sheet keeps the full
reading width. Avoid tilted type, translucent paragraphs and a deck shuffle
that asks the reader to follow the navigation itself.

Start at the [partly shaded minute](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437).
Choose **Why area?** and open **Why do the seconds cancel?** when the
factors meet. Does each sheet feel connected to the question you chose?
Press Escape or touch the exposed edge. Does your eye find the interrupted
step as the sheet recedes? Repeat on a narrow phone. A fresh link shows
the settled view. Reduced motion retains the stagger without the lift.

The watch owns a single live graph and equation. A browser view transition
briefly captures the two faces, with the initiating button as the origin.
Where snapshots are unavailable, move just the live face. Keep the effect
local and removable without changing history, scroll or mathematical time.
If a later inspector opens directly from a symbol, revisit the idea of
returning emphasis to that precise occurrence. If the visible edges stop
explaining the chain of questions, revisit [Zoom out](#three-ways-back).

### Then test a return through two levels

**Approved through the second visual review** · 19 December 2026 ·
`run-contract.kp.watch-cards-20261219`. The author selected prose above
and proposed stacked cards. The comparison readings retain the earlier
single excursion. The ordinary essay still works by scrolling alone.

Open [the area card](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437#why-area)
and scroll until the rectangle's height and width start moving. Choose
**Why do the seconds cancel?** while the factors are still moving. On
[the second card](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437#why-seconds),
notice which part of “two seconds” survives. Use the exposed question
above the card, Escape or browser Back twice. A direct link starts a fresh
explanation with a return to the units step. Opening from the product
retains its exact interrupted position. The [text reading](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&mode=text)
offers both questions as nested disclosures.

The two cards share the watch graph, measured product and scroll cadence.
The original question and then the area question appear on the exposed
edges. The whole argument still needs to make sense without opening either
card. Try these checks before considering wider reuse.

* Interrupt the [partly shaded minute](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=essay&cue=minute&p=0.437).
  Open **Why area?**. At the product, open **Why do the seconds cancel?**
  Follow three metres per second for two seconds into six metres. Reuse
  the existing units explanation. Keep required reasoning on the main path.
* Keep one full-width reading active. A quiet paper edge, slight recession
  and the parent's question could show where it came from. Compress older
  edges on phones. Avoid cumulative shrinking, competing animations and
  the [rejected workspace shuffle](2026-11-25-recency-window-stack.md).
  Keep a clear return action even with depth effects disabled.
* Back, Escape or the visible parent edge should unwind one level. Restore
  each parent’s object, cue, progress, sentence, scroll offset and focus.
  Preserve link restoration, accessible text and keyboard navigation.
  Check closing mid-motion, resizing and reopening, including Firefox.
  First return to the product, then to the same partly shaded minute.
  Can the reader explain why the area measures distance and predict which
  two seconds to compare next? Restoring pixels alone cannot answer that.

**When readers lose the larger question despite a precise return**,
revisit [Zoom out](#three-ways-back) and show the chain of suspended
questions. When readers need to compare successive sentences, try
[holding the premise or unrolling the reasoning](#one-thought-at-a-time).
When inspection grows beyond this example, revisit identifying a symbol
in context, scoped glossaries and pointing to an exact occurrence inside
a detour. Defer arbitrary depth, shared navigation infrastructure and the
[Fourier example](#what-to-revisit) until the local return earns them.

## Bring the strips together

[Start with the watch](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=cinema&cue=opening&p=0).
Scroll normally. Follow the rising speed, then the falling average.
When you see the two strips, try predicting the sign before the calculation.

* [Just before they move](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=cinema&cue=out&p=1).
  Watch the old second on the left. Can you keep track of it without
  needing to remember its color?
* [Side by side](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=cinema&cue=shared).
  Scroll back a little, then forward. Tap a piece during the move and
  resume. Keep going until both seconds are back on the graph.
* [The cancellation](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=cinema&cue=cancel&p=0).
  Can you recognize the same subtraction in the symbols?

The [paired projection](../../../src/tutorial/running-watch/cinema-pair.ts)
widens the real curved pieces equally along the time axis. The vertical
speed scale and baseline stay fixed. The watch stays at the same evidence
moment while the pieces travel. Back restores the reading offset. Copy
link still shares the mathematical evidence independently of staging.
The [reading](../../../src/tutorial/running-watch/cinema.ts) loads only on
request. The scoped check is `npm run visual:running-watch`.

The moving light still left too many things to follow. A new sentence
could arrive before the last change made sense. Keep the scroll, the
brackets and the same arrangement on a phone and a wide screen.

Try one short thought above one principal object. Start with the conflicting
watch readings. Build up distance as area. See which second comes in and
which falls away. Bring those pieces to the middle on one scale. Let the
reader predict the sign, read the subtraction and follow both pieces
home. Recover the claim about the watch and explain the shared minute
with the original cancellation.

Test the comparison without words or color. Can you see what changed,
where it came from and which piece is larger? Scroll back and inspect a
piece. The same evidence should return you to the same point.

Only the first bracket of the running watch opts in via `attention=cinema`.
Keep the FTC host, measured graph, native equations, score, evidence,
earlier readings and later passages. Removing this option rolls back the
study. Stop for visual review before reuse or promotion.

## Light the first bracket

**[Enter the little theater](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=theater&cue=out&p=1)**.
Start on the outgoing second and scroll through “Only the edges change.”
Continue until the next question. Compare the [same compact passage with
colored highlights](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=return&cue=out&p=1).
Does your eye go to the right place before anything moves? Where does the
lighting itself become a distraction?

* [The old minute](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=theater&cue=subtract&p=0).
  Scroll a little back and forward. The sentence hands the light to
  the whole signed group.
* [The two copies](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=theater&cue=cancel&p=0.28).
  Follow them back to the shared area. Try **Shared area** and **Resume**.
* [The edges](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=theater&cue=cancel&p=1).
  The two strips take priority. The paper returns as you scroll out of
  the result. Reverse to recover the same comparison.

**Decisions to revisit.** Keep the house light steady during the action.
The first version gave the answer and equation competing pools at the
end. This version gives them softer light until the scene opens up.
Check a monochrome view when assessing the treatment. Seeing the light
on the right glyph still leaves the question of where a reader looks.

The [local adapter](../../../src/tutorial/running-watch/theater.ts) uses one
transparent canvas at CSS resolution. It cuts soft openings in the scrim
using the native compositor's measured tracks and the plot coordinates.
It never draws a second equation or graph. It needs no independent clock.
The controls remain usable throughout. Inspection, forced colors and high
contrast preferences remove the scrim. The [score](../../../src/tutorial/running-watch/lighting.ts)
and canvas load only for this comparison. The watch reader exposes ink
positions to make this possible. No shared compositor change was needed.

`npm run visual:running-watch` checks the actual mask at the glyphs,
the middle and the two strips. It includes a grayscale capture, 320,
390 and 1280 CSS pixel views and enlarged text. The inspection and reload
checks run in Chromium and Firefox. The full release matrix, actual phones
and learner judgments remain open.

### Scope of the theater study

**December 19, approved for one visual comparison.** The compact watch
asked readers to follow a succession of gold, red and blue highlights.
Keep color for identity. Can the same light tell you where to look
through prose, a signed group, two moving terms and a region of the graph?

Use `attention=theater` on the existing FTC running watch. Keep its compact
reading, history, controls, ordinary scroll, measured native KaTeX paths,
SVG marks, correspondence IDs and score. Restrict the effect to the first
cancellation inside its brackets. Remove the option to restore the default.

* **Direct the light.** Establish which object receives attention from
  which other object. Lower the light once and restore it at reconciliation.
  Check the score, reversal, orientation and vision before adding paint.
* **Judge the passage.** Follow the existing paint owners. Preserve inspection,
  focus, reduced motion and direct entry. Compare the compact version at
  phone and desktop widths. Check the actual light against the moving pair,
  graph and caption. The risks are visual fatigue and losing the context.

One interactive run, one heavy process at a time, one commit per checked
package. Allow local reader and test repairs. Use scoped watch tests,
types and the watch browser check. Reserve the last half hour of a three
hour ceiling for review and backup. Stop for human judgment, a missing
capability, scope or authority. No global lighting, other lessons, external
spending or release. Only consider a second caller after a reader can
follow the whole transfer comfortably, including without color. Shared
rendering decisions and release checks follow that second example.

## Enter C and return to the whole

**[Try the compact reading](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=return&cue=out&p=1)**
from the outgoing second. Scroll through “Only the edges change.” Look
away at the graph while the sentence changes. Can you recover the last
thought? Compare the [flat guided version](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=guided&cue=out&p=1)
at the same point. Is the motion still welcome after several passes?

| Where to stop | What to judge |
| --- | --- |
| [Old minute](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=return&cue=subtract&p=0) | Scroll slightly back, then forward. Does the phrase lead you to the entire signed group before the parentheses disappear? |
| [Return to the area](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=return&cue=cancel&p=0.531) | Follow the two copies. Choose **Shared area**, then **Resume**. Are you back where you expected? |
| [The two edges](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=return&cue=cancel&p=1) | Why is the middle still shaded when C has disappeared from the difference? Predict the sign of the change from the two strips. |

**Design choices for review.** Prose rises in the existing reading distance,
with one previous sentence above it. The shadow suggests a plane without
moving the axes. The compact plot caps width at 25 rem and reduces height
on taller screens. Preserve the full width on small phones so the two
one-second strips remain distinguishable. Use the vacant equation line to
define C. Keeping it above collided with the incoming sentence at small sizes.
The final statement begins after the terms meet. The numeric result still
waits for settlement. No scrolling is intercepted.

This required [reader code](../../../src/tutorial/running-watch/return.ts)
and [opt-in styles](../../../src/tutorial/running-watch/return.css).
The signed group is measured at layout. Reading advances without preparing
new glyphs. Use `npm run visual:running-watch` for the comparison. The
ten-pass check samples 20 positions per traversal at 390 px. It checks
clipping, cue ownership and plot stability. Short-screen and enlarged-type
passes supplement it. Inspection and reload are checked in Chromium and
Firefox. Only a person can judge where their eyes went and whether the
rhythm grows tiring.

### Reason and scope

The guided version helped, but the reader often saw a new sentence only
after the old one was gone. The new experiment asks whether you can look
away at the graph, find the thread again and tell someone why the runner
keeps the distance even though the two copies of C disappear.

**Approved scope, December 19.** One reversible reading, `attention=return`,
on the existing FTC running watch. Keep the flat guided reading and default
intact. The first bracket shares a compact plot so the axes stay put.
Only shared → collect → subtract → cancel receives new direction. The watch
score and correspondence IDs, measured SVG graph, native KaTeX compositor,
scroll clock and inspector still own the lesson. No second timeline.

1. **Teach the comparison.** Keep the previous thought and name the next
   thing to follow. Project the handoff from reading to action and back,
   including reversal. This addresses the missed change first, with little
   renderer risk. Check the projection, charter, orientation and vision.
2. **Make the return visible.** Use that projection for an overhanging
   sentence, local contrast, the common area, the signed terms and the
   surviving strips. Protect units, thin strips and native endpoints.
   Compare the first and tenth traversals, small screens, inspection,
   reduced motion and direct links. The risk is fatigue or geometry drift.
   Use the scoped watch unit, type and single-worker browser checks.

Commit each checked package. Allow local reader and test repairs. Budget
up to three hours, reserving the last half hour for checks and handoff.
Stop on scope, authority or missing capability, or at one visual review.
Dropping the option restores the earlier presentation. Keep the treatment
only if the sentence wins first, its referent is clear before motion and the
return explains the two edges without tiring the reader. After acceptance,
try a different caller before extracting shared behavior or release testing.
No other lessons, platform changes, publication or learning claims.

### What to revisit

**Read the same whole twice.** A successful return can leave the ink
unchanged. Can someone now point to what an operation does, predict a
change, or reconstruct it from a different representation without hints?
Distinguish noticing, following, comparing and reconciling. A spotlight
that helps with one can hide essential evidence for another.

**Try the Fourier transform later.** Start with a signal and a question
about one frequency. Open the complex exponential into a rotating unit
vector. Let a real signal scale it with sign, accumulate the contributions
with their time widths, then vary the frequency. Distinguish the complex
result from its magnitude. Reassemble the original equation. Enter from
the geometry next time, then ask what the same operation buys us in sound
and imaging. Separate the scale for seeing the whole from the scale for
inspecting a part. Make any magnification explicit.

**Keep a familiar rhythm.** A reader should recognize where a new thought
will arrive, compare it with the last one and stop anywhere in stillness.
Explore transforming just the changed words or unrolling adjacent equations
when comparison warrants it. Revisit semantic faces for paper and WebGL
only with another caller. Preserve a path from a learner's pointing gesture
back to the exact moment, even inside a nested explanation.

## Compare the two readings

**[Start with the guided reading](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=guided&cue=out&p=1)**.
Scroll from the outgoing second until the next question appears. Then
try [the original](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=out&p=1)
from the same place. Where did you first have to choose between reading
and watching? What would you tell someone who thought the runner had
lost the distance in the middle?

| Pause | Guided | Original |
| --- | --- | --- |
| Find C | [Shared distance](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=guided&cue=shared) | [Shared distance](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=shared) |
| Watch the pair meet | [Midway](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=guided&cue=cancel&p=0.5) | [Midway](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=cancel&p=0.5) |
| Compare the strips | [Settled](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&attention=guided&cue=cancel&p=1) | [Settled](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=cancel&p=1) |

At the midpoint choose **Shared area**, then **Resume**. You should
return to the moving pair. **Copy link** carries the mathematical
moment alone. The browser address also carries the guided preference
during inspection so a reload can recover it. For a local restart run
`npm run dev:client -- --host 127.0.0.1 --port 8196 --strictPort` in this checkout.

**Earlier recommendation for the flat comparison.** In the first pass
(`1c603a11b`), deferring the result and preview cleared competing prose.
The brightly colored time ranges still drew the eye. The second pass
(`6ca6d9dee`) quiets the meter, lets the overlap regain color as the two
copies return, then brings the two edges forward. The definition moves
beside C when the measured line fits. Otherwise it stays in the caption.
See [the four cues](../../../src/tutorial/running-watch/guidance.ts).
This required a local reader change. The math, native paths, palette,
scroll distances and ordinary watch address remain intact.

**What we checked.** In `npm run visual:running-watch`, both readings
had matching cue positions at 390 and 1280 CSS pixels. At 320 × 620
and at 125% text size the definition returned to the caption. In both
Chromium and Firefox, inspecting at progress 0.531, reloading and resuming
restored the moving pair and its emphasis. A deliberate selection had
initially lost to the graph's resting fill. The guided version now gives
that selection priority. These are browser observations, with no learner
or physical phone study yet.

The final 390 px Chromium sample visited 16 positions in the four cues.
Both readings triggered 369 layouts on first traversal and 181 on replay.
The slowest two-frame waits on the first pass were 59 ms for the original
and 52 ms for the candidate. Treat these as local diagnostics only.
Revisiting preparation cost remains worthwhile before a broader rollout.

## Why this passage

**Approved for one opt-in comparison through visual review.** The first
watch review singled out the colors, smoothness and movement between
geometry and notation. It also exposed a problem. At the very moment
the mathematics becomes interesting, the reader has to choose between
several explanations and several places to look.

**Can a new calculus student see why 59 seconds of running drop out of
the comparison, just by scrolling?** Keep the page as stable as an
illustrated textbook. Let the eye travel. Move an object when seeing
where it comes from or goes teaches something.

## Try the original first

[Begin with the two strips](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=out&p=1).
Scroll through the first cancellation. Pause where you first have to
choose between reading and looking. Which sentence did you read? What
did you miss while reading it? Try reversing there.

The watch compares seconds 10–70 with 11–71. Call the distance covered
from 11 to 70 **C**. The two windows each contain those same 59 seconds.
The runner really covered that distance. Its contribution to the
*difference* vanishes because we count it once with each sign.

| | Distance |
| --- | --- |
| New minute | C + in |
| Old minute | out + C |
| New less old | C + in − out − C |
| Change | in − out |

The outgoing strip has greater area. The average falls because the
distance in the window falls while the duration stays fixed. This is
a comparison over one second. The later argument about instantaneous
rates still has work to do.

## What competes today

The heading, paragraph, readouts, graph, formula, result and next question
can all ask for attention. At the start of `cancel`, the paragraph already
states what remains, the result gives the numerical consequence, and the
next question asks about ten seconds. Meanwhile the two copies of C are
about to move. This is a concrete hypothesis about the reported overload.
We have no observation of a student's gaze yet.

The [score](../../../src/tutorial/running-watch/score.ts) already names
the shared distance and later switches attention to the two strips.
The [graph](../../../src/tutorial/running-watch/minute-graph.ts) already
softens the overlap. The [caption and preview](../../../src/tutorial/running-watch/reader.ts)
and [readouts and result](../../../src/tutorial/running-watch/plate.ts)
follow their own cues. Start by bringing their timing into agreement.

## The proposed reading

One observation or one comparison should lead each beat. The question
stays in a predictable place. A short phrase may sit beside the evidence
if that saves the reader a trip. Give the conclusion its own quiet moment.
The words below are examples for review. Only one version of a thought
should demand reading at a time.

| Moment | Where to look and what to read | What makes room |
| --- | --- | --- |
| [Shared](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=shared) | “How much of the run do both minutes share?” Let the reader find the overlap. Name C as the distance in those 59 seconds. | Keep the two time intervals available for checking. Hold back the subtraction and answer. |
| [Collect](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=collect&p=0.5) | “Follow C into both minutes.” The same region supplies both terms. | The graph remains the point of origin. Let the moving labels do the explaining. Keep the numbers still. |
| [Subtract](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=subtract&p=0.5) | “Subtract the whole old minute.” Follow the outer minus across the old total. The old C acquires its own minus. | The equation leads. Keep enough of the graph to recognize the two edges. Introduce no new text during distribution. |
| [Cancel](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=cancel&p=0.5) | Follow the two occurrences back to the shared region. Let the reader see C − C together before it disappears from the difference. | No competing readout change, incoming paragraph or preview. Keep the minus before “out” legible. |
| [Settle](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=cancel&p=1) | Look from “in − out” to the two strips. “More distance left than entered.” Give the existing numerical result in context. | The overlap stays recognizable. Release the next question only after the comparison has had room to land. |

Use existing reading space and ordinary scrolling. A reader can stop at
any point. Reverse scroll must put each thought back where it belongs.
Preserve the invitation to keep scrolling and the next item in the document.
No snap, forced pause, extra blank corridor, or moving the reader to a symbol.

## How to isolate the cause

Work on `shared → collect → subtract → cancel` only. Watch the entry from
`out` and the exit into `ten` for discontinuities. Keep a direct way to
compare the original and candidate on the same host, at the same cue and
progress. Keep the treatment opt-in for review. Keep review settings
separate from [versioned evidence](../../../src/tutorial/running-watch/evidence.ts)
so a copied link retains its exact meaning and strict validation.

1. **Edit the timing of the prose first.** Highest value, least risk.
   Use the existing caption space for one leading question or instruction.
   Hold results until their evidence has settled. Let inspection controls
   remain discoverable and operable. Keep the palette, layout and movement
   unchanged. If the eye now has a clear path, stop adding effects.
2. **If the wrong object still wins, change relative emphasis.** Keep
   the shared region, incoming strip and outgoing strip recognizable.
   Reduce competing saturation or contrast selectively. Compare the
   equation and graph as a pair. Keep axes, signs and units legible.
   Never signal meaning by color alone. Remove any treatment that obscures
   the origin or makes the reader hunt for it on reversal.
3. **If a word and its referent still feel separated, try one local phrase.**
   At the overlap try “Distance in the same 59 seconds” beside C, replacing
   the equivalent sentence. Anchor it once to the settled region, clear of
   moving symbols. No hover, tooltip box or pursuit of a moving target.
   When space is tight use the reserved caption position for the same words.
4. **If the entire graph still competes with the equation, test depth separately.**
   Let one plane recede gently in place. Keep endpoints and apparent
   line weights stable. Reject depth if it reads as a change in quantity,
   moves a target away from its label or disrupts the transfer. Keep a
   flat reading for reduced motion. Defer reordering and camera moves.

Keep only a change that addresses an observed difficulty. Recheck the
previous version after each addition. Bring one recommendation and its
baseline to the reader, with an alternative only for a real unresolved
tradeoff. Pair each with the same entry link and two paused moments,
one during the motion and one after it. No settings panel or separate demo page.

## The review that decides it

**Start without hints.** Give the reader the natural entry link and only
“Scroll down.” Ask afterwards what stayed the same, what changed and
where they first felt torn between reading and watching. Then ask them to
point to what the two C's represent and explain why a minus survives.
Avoid naming the target before the first pass. If comparing with fresh
readers, vary which version comes first. Familiarity affects the second pass.

**Look for failure as well as preference.**

- If the reader says the middle distance was never run, the disappearance
  has obscured the meaning of subtraction.
- If the reader can repeat “in minus out” but cannot locate the strips,
  the return from notation to geometry failed.
- If the reader loses the minus, misses the motion while reading, needs
  to reverse just to catch the prose or cannot find what comes next,
  identify the first competing beat. Revise that beat before widening scope.
- Reverse midway, inspect a different object and resume. The reader's
  choice takes precedence during inspection. Restore the exact origin
  and the instructional emphasis together on return.

**Decision.** Keep the simplest treatment that makes the path clear in
both directions and preserves the original's visual pleasure. The reviewer
can accept, request a specific revision or keep the original. Record which
choice helped, where and why. Aesthetic approval and a student's unaided
explanation are different evidence. A later trial can ask someone to mark
the shared distance on paper and explain a different pair of windows.

**A short form for feedback.** “At ___ I was reading ___ when I wanted
to see ___. I would keep ___.” Record the cue and progress with that
observation so a future revision can reopen the exact moment.

## Delivery boundary

The [watch review](2026-12-18-running-watch-ftc.md#authority-and-preservation)
and commit `8eafe5425c07` identify the baseline. Preserve the [run model](../../../src/tutorial/ftc-running-watch.ts),
score identities, [correspondences](../../../src/tutorial/running-watch/attention.ts),
[passage clock](../../../src/tutorial/running-watch/passage.ts), SVG graph and
[native KaTeX compositor](../../../src/tutorial/running-watch/native.ts).
Keep the [existing cancellation path](../../../src/tutorial/running-watch/cancellation.ts).
No edits to the underlying arithmetic, other lessons, editor or global styles.

Derive the leading text, focus, context and deliberate reveals together
from the current cue and progress. Treat identity, emphasis, presence and
historical traces separately. Use the existing attention and paint owners.
No second clock, global store, opacity override on a compositor-owned
symbol or per-frame layout measurement. Preserve semantic addresses and
the complete [text reading](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&mode=text).
Keep required information accessible. Preserve keyboard focus, high
contrast, reduced motion and touch access. Unsupported rendering should
report a located, typed gap.

| Work after approval | Risk and verification | Recoverable boundary |
| --- | --- | --- |
| Capture the baseline and establish the text comparison | Low. Check the four cues, preview timing, direct entry, reversal and unchanged scroll distances. | One opt-in change with its focused checks. |
| Resolve remaining visual competition only if observed | Moderate. Exercise the actual native symbols, graph marks and controls at rest and in motion. Test one treatment at a time against the previous pass. | Each retained addition can be reverted independently. Keep the rationale in this review. |
| Verify and present the comparison | Standard. Test seek, interruption, reverse, reload, inspection return, short screens and accessible readings. Check adjacent cues, the two minuses at second 72 and the unassisted teacher question. | One review link pair and concise findings. Stop for judgment. |

Use `npm run test:running-watch` and `npm run typecheck:running-watch`.
Extend `npm run visual:running-watch` for a small Chromium comparison at
390 and 1280 pixels and the existing Firefox return check. Run one
browser worker at a time. Compare matching scroll positions and check
that no new preparation stall, duplicate glyph or repeating layout work
has appeared. Keep screenshots disposable. Reserve full browser and
performance studies for a candidate selected for reuse.

Propose one interactive round of roughly 1–3 hours, capped at four including
the last 30 minutes reserved for checks and handoff. Finish early when
the comparison is ready. Repair local regressions within this boundary.
Stop for review, exhausted time, a missing rendering capability or a
decision that would change the mathematics or scope. Execution belongs
to `run-contract.kp.watch-salience-20261219`. The original watch run remains closed.

## After the first judgment

Only after acceptance, propose a second case with different demands.
Use the [equal-area strip](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=level&p=0.25).
Here the reader must keep a curved region and a rectangle in mind while
the height changes. Can the same approach help a reader see what stays
constant without suppressing the evidence needed for comparison?
Then withdraw help at the [second watch](http://127.0.0.1:8196/?view=ftc-tutorial&lesson=running-watch&cue=teacher).
Keep the chain rule and the origin of e available for later lessons.

Share only behavior that survives both cases, reversal and independent
visual review. A future **face** could inherit a visual role and local
overrides. Keep object identity independent of attention. Resolve theme
changes into vanilla CSS variables for prose, notation and SVG, and
cached palette or uniform updates for WebGL. A curve should remain
recognizable through a surface cut, rotation to a plane and return.
Test apparent contrast, thickness and occlusion in each medium before
committing to a common representation. This round adds no face system.

## Three ways back

**Why publish a structured document?** A learner can follow an explanation
in time, spread it out in space, then compress familiar reasoning into
a reference. A useful document should grow more valuable as the reader
becomes more fluent. These are design directions for later work.

| Reader's question | Action | What must survive |
| --- | --- | --- |
| “Which step did I miss?” | **Unroll.** Lay out the successive equations with optional reasons. Follow C across lines and back to its region. Replay one transition, fold familiar steps and resume. | Order, justification, occurrence and correspondence across representations. |
| “What does this mean here?” | **Identify.** Select a mark, symbol or sign. Show its local definition, units, current value, purpose and first use. Collect declared definitions into a scoped glossary. | Local bindings and assumptions. The two minus signs can look alike and answer different questions. Distinguish authored definitions from inferred suggestions. |
| “Why did we come here?” | **Zoom out.** Turn the table of contents into a view of the argument. Show the original question, the current detour, what has been established and what it unlocks. | The suspended question, evidence and precise return point at each depth. |

For example, let the right edge of the watch open into the investigation
of accumulation. In the outline, keep “Why is my average falling?” visible
as the reason for the detour. When the reader learns that the rate of
accumulation is the speed at the edge, let that result return to its place
in the argument. The outline itself can animate this reconciliation.

Keep guided reading quiet. Inspection is available on demand. A reader
can point to an exact occurrence and moment, ask what changed or why it
was valid, and return with the question intact. Longer term, the same
references can support following an object's history, changing notation,
comparing two moments, compressing a familiar proof or withdrawing steps
for retrieval practice. Derive views from the same reasoning and preserve
authored explanations wherever a transformation alone cannot supply a reason.
