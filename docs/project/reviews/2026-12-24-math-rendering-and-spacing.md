# When a group leaves a fraction, what happens to the space?

**Math rendering review · December 24, 2026 · Revision `fcda79754ad8`**

KP can typeset a substantial set of expressions independently, move individual occurrences, keep a fraction together and transfer a label between views. The most consequential limitation shows up when the surrounding math has to change shape while a group changes parents. The group and the structure it leaves can each arrive at exactly the right place and still cut through each other on the way.

These are findings and design suggestions for the [lab](http://127.0.0.1:8217/experiments/math-layout/course.html). The [second round](2026-12-24-math-authoring-review.md) remains under visual review. Run `npm run dev:math-layout` if the local links are unavailable. The intermediate links assume normal motion settings. Reduced motion can snap to a reading stop.

**Later discussion, December 24.** [Prose over a continuous stage](#prose-over-a-continuous-stage) connects the geometry questions to reading, inspection, reuse and static editions. The [next pass](../2026-12-24-prose-and-stage.md) is a proposal.

## A thirty-second demonstration

Open [Factor](http://127.0.0.1:8217/experiments/math-layout/course.html?view=factor&at=250), [the midpoint](http://127.0.0.1:8217/experiments/math-layout/course.html?view=factor&at=375), [a little later](http://127.0.0.1:8217/experiments/math-layout/course.html?view=factor&at=400) and [Separate](http://127.0.0.1:8217/experiments/math-layout/course.html?view=factor&at=500). Watch the left parenthesis and the bottom of the letter $a$.

$$
\frac{x(a+b)}{x}\quad\longrightarrow\quad\frac{x}{x}(a+b),\qquad x\ne0.
$$

The parenthesized sum starts inside a numerator and finishes beside a quotient. Its internal spacing survives. The fraction rule passes through the parenthesis and then $a$ as the sum descends.

| Measurement in em | Factor | Separate |
| --- | ---: | ---: |
| Complete expression width | 3.6904 | 3.6904 |
| Fraction rule width | 3.6904 | 0.7320 |
| Baseline of the group relative to the main line | −0.6770 | 0 |
| Left edge of the opening parenthesis ink relative to the equation center | −1.0922 | −1.0122 |
| Right end of the rule relative to the equation center | 1.8452 | −1.1132 |

The denominator shifts left 1.4792 em, exactly half the change in rule width. A measurement of the enclosing rectangle alone would see no change in width. The important event is **which parent gets to use that space**.

The [proof player](../../../src/experiments/math-layout/course/proof-tracks.ts) centers each settled reading and generally uses the same eased progress for horizontal placement, vertical placement and rule width. During the 1.35-second separation, the opening parenthesis reaches the bar well before it has retracted. Sampling the actual filled outlines at the slider positions found contact from 329 through 472, about 0.77 seconds. The letter $a$ crosses at 390–440. This is a reproducible transit problem. The two settled equations are correct.

### A better order within the same time

I would keep the upper x pinned. Move the denominator with the shortening rule while the sum stays high enough to clear it. Let the sum start down as the right end withdraws past it. On reversal the sum lifts clear before the bar grows back. The intended cue is the change in scope of the division.

I tested that idea numerically using the current endpoint geometry. For a group leaving above and to the right, the available separation is the larger of its vertical clearance above the rule and its horizontal clearance past the right end. One positive clearance is sufficient. This is a conservative check for this particular move. Overlap of both bounding rectangles alone would require inspecting the ink.

| Group leaving the numerator, with x retained | Current simultaneous motion | Finish horizontal change by 60%, start descent at 40% | Complete horizontal change before descent |
| --- | ---: | ---: | ---: |
| (a + b) | −0.405 em | +0.049 em | +0.101 em |
| Two fractions inside sized parentheses | −0.754 em | +0.006 em | +0.120 em |
| Four fractions inside sized parentheses | −0.997 em | −0.043 em | +0.120 em |

Each value is the minimum over 1,001 samples. For each active interval I used the existing smooth easing $3t^2-2t^3$ with $t$ running from 0 to 1. The last column divides the time equally between withdrawal and descent. The last two rows use the endpoint envelopes of $a/b + c/d$ and $a/b + c/d + p/q + u/v$ inside the fences, each set as stacked fractions with an outer divisor $x$. They are geometry experiments, without animated changes of glyph or fence design. The alternatives have no visual approval. I favor deriving the earliest safe descent from the actual contents and using the established easing within that window. A universal timing percentage would be fragile.

One more revealing case uses a very wide denominator. For $x(a+b)$ divided by $a+b+c+d$ with a nonzero denominator, the denominator already determines the bar width of 5.7383 em. Pulling the sum out leaves the bar unchanged. Instead the whole expression grows from 5.7383 to 8.6968 em. A rule that always shrinks the bar on extraction would fail here.

## How good is the type?

There are three paths worth distinguishing. The first lab uses [KP layout with KaTeX metrics](../../../src/experiments/math-layout/layout.ts) and SVG text. The animated integral and triangle use that family. [KP Equation](../../../src/experiments/math-layout/face/typeset.ts) uses a [Latin Modern Math subset](../../../src/assets/fonts/kp-equation/README.md) with 761 glyphs, 56 constants, optical forms for scripts, measured outlines and recipes for tall constructions. The factoring example uses this path. The production reader still has its own native KaTeX path. Resolving a problem on one path gives us a comparison for the others.

### What improved

[Compare the 64 inputs](http://127.0.0.1:8217/experiments/math-layout/course.html?view=same-input&set=all&guides=1#operators-double) with **Guides**, **Overlay KP** and **Inline**. Both styles rendered across all three columns. In this Chromium run the aligned baseline markers differed by under 0.08 px. The sheet aligns those markers deliberately. It does not guarantee equal ink, natural line heights or spacing.

| Display measurement at 27 px, in em | KP Equation | KaTeX | MathJax |
| --- | ---: | ---: | ---: |
| [Single integral](http://127.0.0.1:8217/experiments/math-layout/course.html?view=same-input&set=operators&guides=1#operators-integral) rise | 1.361 | 1.360 | 1.361 |
| Double integral expression width | 5.201 | 5.470 | 5.422 |
| [Indexed nested root](http://127.0.0.1:8217/experiments/math-layout/course.html?view=same-input&set=tall&guides=1#tall-degrees) width | 10.524 | 10.049 | 9.985 |
| [Aligned matrix derivation](http://127.0.0.1:8217/experiments/math-layout/course.html?view=same-input&set=lines&guides=1#lines-matrix) rise | 4.267 | 4.600 | 4.000 |

The small display integral is largely resolved for the measured example. The double integral still deserves a look at the lower limit. KP reserves 1.061 em below the baseline there, against 0.911 for KaTeX and 0.896 for MathJax. The independent outlines also look lighter than KaTeX to my eye. The two reference engines disagree materially on the nested root and aligned rows. I would judge readability, clear attachments and consistent rhythm before pursuing identical dimensions.

[Inspect j in the deep nest](http://127.0.0.1:8217/experiments/math-layout/course.html?view=tall-math&sample=deep&px=27&optics=bounded&guides=1&piece=root.2.inside.body.inside.body.2.body.body.0.sub.sub.0). At 27 px, unrestricted 94% scaling takes the inner x to an effective 18.63 px em and j to 9.31. The bounded option gives 24.30 and 13.50. These figures describe the local em size. Ink height varies by glyph. I prefer the bounded option for comparison with full size. It is opt-in. Actual radical bodies and sized fences trigger it. Literal parenthesis characters in a row do not. We still need a judgment about which printed groups deserve that treatment.

### Where spacing goes wrong

The [independent row layout](../../../src/experiments/math-layout/face/typeset.ts) distinguishes a sign from a binary operator, spaces across transparent annotations and uses smaller gaps in scripts. A typical relation adds 5/18 em on each side, binary plus 4/18, and a thin space 3/18. At 27 px that is 7.5, 6 and 4.5 px respectively. These are additions to the advances of the glyphs. Side bearings and overhangs also affect the white space the eye sees. The [fraction and script layout](../../../src/experiments/math-layout/face/stack.ts) uses font measurements for vertical clearance and script placement. Some choices, including the 0.08 em extension on each side of the widest fraction child, are KP policy.

- **Annotations.** In the older layout, plain `a+b` measured 2.1800 em. Wrapping `+b` in one named part produced 1.7355 em with exactly the same TeX. The plus was treated as a leading sign. Both 4/18 em spaces disappeared, a total of 12 px at this size. KP Equation measured 2.1804 em either way, with unchanged glyph positions. This property matters whenever a teacher makes a group selectable or hides it for recall.
- **Imported space.** Try [explicit thin spaces](http://127.0.0.1:8217/experiments/math-layout/course.html?view=macros&source=P%5C%2CT%2BV%5C%2CV%2BV%5C%2Cb) and open **Expanded LaTeX and operations**. The [tokenizer](../../../src/math/latex-tokenizer.ts) skips `\,`. The [integral projection](../../../src/experiments/math-layout/latex/projection.ts) inserts a thin space before a differential independently. Elsewhere `a\,b` and `ab` both came out at 0.958 em. Preserve the author's explicit choice in the written form while keeping the mathematical product the same.
- **Italic neighbors.** Zoom in on [PT, VV and Vb](http://127.0.0.1:8217/experiments/math-layout/course.html?view=macros&source=PT%2BVV%2BVb). KP Equation has the outlines and italic corrections, but ordinary adjacent variables advance by the nominal width. V advances 0.583 em and its ink reaches 0.769 em. Vx cleared in this test, while VV did not. A pair-sensitive spacing rule deserves investigation. Blindly adding the full overhang everywhere would open many pairs unnecessarily.

Across all 2,704 ordered pairs of upper- and lowercase Latin variables in display style, 800 pairs had overlapping horizontal ink ranges. Only 62 showed sampled filled-outline overlap. I found no such contacts between separate marks on the 64 settled comparisons in either style after excluding intentional joins within the same assembly. This is why I would keep both the familiar equations and short adversarial pairs in the review.

## How a symbol can change parents

I would keep the mathematical tree and the hierarchy of layout boxes. Give each visible occurrence an address and let its paint move in the coordinate system that best serves the explanation. A token may have multiple meanings in context, one local placement per view, and several visible descendants. The [existing correspondence model](../../../src/semantic/correspondence.ts) distinguishes preserving identity, changing role, producing copies and combining inputs.

The lab already has three complementary demonstrations.

| Try | What it establishes | What remains open |
| --- | --- | --- |
| [Lift the numerator](http://127.0.0.1:8217/experiments/math-layout/night.html?view=live-layout&at=250), then select **Release** and **Restore** | The same mark can move while its old space stays reserved. On release the bar shortens from 3.3905 to 2.2427 em, the denominator moves left 0.5739 em and the trailing z moves left 1.1478 em. The equals sign stays put. | This is an explicit [three-layout calculation](../../../src/experiments/math-layout/slot-motion.ts) for one kind of slot. The generic proof player has no equivalent instruction for arbitrary nested slots. |
| [Move Δy from the graph](http://127.0.0.1:8217/experiments/math-layout/night.html?view=triangle&at=500), then try **Copy into distance** and **Vertical** | A move gives up the graph label. A copy keeps it. The diagram and equation share an SVG, the destination is reserved and an undefined slope blocks the transfer. | [The destination](../../../src/experiments/math-layout/night/triangle-reading.ts) must accept the unchanged pair. The scene has two prepared arrangements. It does not test a moving target in another scrolling panel. |
| [Lift a table row](http://127.0.0.1:8217/experiments/math-layout/night.html?view=vacant-row&at=400), select **Close**, then reverse | The [table player](../../../src/experiments/math-layout/night/vacancy-player.ts) moves the original SVG cells from their DOM homes into a shared layer and back. On resize it recomputes placement and samples the same moment. KP and CSS Grid differed by at most 0.041 CSS px over the desktop samples. | This is a local translation between known parents. Independent scrolling, clipping and nested rotations need separate tests. |

### What I would carry through a transformation

**Internal spacing travels with the group. External spacing belongs to the relationship between that group and its neighbors.** A parent can keep space for something that has left. A new parent can reserve space for something still in flight.

Consider $0-y\to-y$. The minus survives, but it stops being subtraction between two operands and becomes the sign of $y$. Its old left gap disappears with the zero. The gap between the minus and $y$ should close too. Attaching a permanent margin to the minus would get this wrong.

Today [row layout](../../../src/experiments/math-layout/face/typeset.ts) adds the gap to a running position, and [box composition](../../../src/experiments/math-layout/face/box.ts) projects each child into its parent's coordinates. The final marks tell us where they landed. They lose the distinction between a gap, padding, centering and a deliberate vacancy. I would preserve the affected relationships when preparing motion, then compile them into the same retained marks the player already knows how to draw. This needs no additional parse.

For an ordinary row, the next origin is the preceding origin plus its **current reserved advance** and the **current gap between the two neighbors**. For a fraction, its width follows the wider of the two current reservations plus its side allowances. Changes propagate outward until the next enclosing measurement stays fixed. A fixed parent can still have moving contents. A moving parent contributes its transform once to every child. A child that is deliberately extracted takes its own path until it lands.

Imagine moving a factor from a table into the numerator of a fraction under a root. The table and the expression are separate elements. The factor has an attached explanation and a line pointing to it.

1. **Prepare both readings.** Resolve the source and target from the same mathematical objects. Measure natural slots, baselines, attachment points, ink bounds and any intermediate reservations. If another cell is still the widest in the column, leave the column alone. If the denominator is still wider, leave the rule alone.
2. **Make room.** Keep the source slot until the departure is legible. Open the receiving numerator to the size it will need. As needed, recenter the denominator, extend the rule, adjust the radical, move the following terms and hold the chosen relation fixed. Only affected ancestors and neighbors participate.
3. **Transfer one visible instance.** Within one SVG, retain the existing group. Between independent elements, map both anchors into a common scene above their local clips. If P maps the receiving parent's coordinates into the scene and W is the desired pose there, the receiving local pose is $P^{-1}W$. That covers invertible 2D transforms. Sample moving parents at the same instant. A projected 3D point needs the camera's projection and an explicit visibility policy.
4. **Land and release.** Give the destination sole responsibility for painting that occurrence at the matching pose. Shrink the old reservation only when its contents have cleared. For a copy, keep the original and give the new occurrence a recorded origin. For a fusion, record all contributors. The attached line, inspection target and hit area follow the live pose throughout.
5. **Keep one clock.** Derive the same state on play, direct seek, reverse and interruption. Rebuild affected placements on a layout change and sample again at the same progress. Reserve browser measurements for preparation and invalidation where possible. An invisible slot is a layout decision and never becomes a new algebraic term.

The [reader’s existing rearrangement timing](../../../src/rendering/equation-linear-rearrangement-frame.ts) already separates reservation, transit, reflow and settlement. The next design question is how to let that timing use the new geometry. A shared playhead permits several coordinated curves. It need not force them all to start together.

## What I would still be cautious about

- **Changing type inside a moving object.** A display x advances 0.572 em. In a superscript the optical form at 70% advances 0.4536 em. Simply shrinking the normal x would give 0.4004 em. The [power table](http://127.0.0.1:8217/experiments/math-layout/course.html?view=pressure&size=4&scope=cell&m=2&n=3&at=250) gives the new coefficient a full-size form with the exponent as its source. [The independent player](../../../src/experiments/math-layout/course/piece-tracks.ts) refuses to retain an incompatible outline and rejects joined assemblies. Twenty-three of the 64 comparison inputs contain a join in each style. Those examples need separate treatment if their joined shapes move.
- **Enclosures.** [Grow the root](http://127.0.0.1:8217/experiments/math-layout/night.html?view=root-growth&at=880) and [insert a matrix row](http://127.0.0.1:8217/experiments/math-layout/night.html?view=enclosures&at=500). The root study waits for the numerator to clear the bar. The bracket study preserves the joins. These are specialized demonstrations. The [new typesetter](../../../src/experiments/math-layout/face/stretch.ts) can draw joined outlines at rest. General motion across a change in the number of pieces remains open.
- **Readability during a rewrite.** At [the integral split](http://127.0.0.1:8217/experiments/math-layout/course.html?view=integral&at=315) the second frame is roughly 26% of its final scale. At [the final substitution](http://127.0.0.1:8217/experiments/math-layout/course.html?view=integral&at=900) the outgoing frame is about 6% and the new material about 33%. I would keep the surviving x + 1 readable as a group and make the old and new roles easier to distinguish. The [caption and accessible label](../../../src/experiments/math-layout/course/proof-controls.ts) currently switch to the nearer complete step. An explicit explanation of the move would be useful to someone stopping midway.
- **Page flow.** In [the paragraph experiment](http://127.0.0.1:8217/experiments/math-layout/night.html?view=prose), choose **Narrow** and compare **Start** with **Lift**. Resizing let the resting paragraph use three lines, then moved the next paragraph down 74.35 px. Reserving space kept it steady at a cost of one line. I would reserve the vertical envelope for display work and keep large transformations out of running prose.
- **Scale and assurance.** [The 256-entry table](http://127.0.0.1:8217/experiments/math-layout/course.html?view=pressure&size=16&scope=row&at=500) kept 2,528 marks and changed 151 for one row. The [round-two measurement](2026-12-24-math-authoring-review.md#costs-and-checks) separates handler time from browser paint. It supports selective replay of prepared geometry. It gives no assurance about many simultaneous transfers across independent panels, screen-reader quality or other browsers.

**My recommendation.** Judge the same-width fraction first. It isolates whether a learner can see the scope of division change with no change in the outer width. Then compare the wide-denominator case and a graph label going into a fraction whose width must grow. Those three examples would tell us much more about the design than additional rigid glyph flights.

### Evidence and limits

I ran 19 focused checks under `npm run visual:math-layout` in Chromium and inspected captured states. The browser evidence includes [the comparison sheet](../../../tests/math-layout-same-input.browser.spec.ts), [table reparenting](../../../tests/math-layout-vacancy.browser.spec.ts), [graph transfer](../../../tests/math-layout-triangle.browser.spec.ts) and [page flow](../../../tests/math-layout-prose.browser.spec.ts). The [factoring checks](../../../tests/math-layout-factor.test.ts) cover identity, positive dimensions, reversal and endpoints. Those pass while the crossing described above remains.

The extra geometry observations used the checked-in measurements and paths on the reviewed revision. For the pair sweep I laid out each ordered pair in A–Z and a–z at default display size and intersected filled horizontal intervals using nonzero winding. Two passes using 24 and 60 segments per cubic and scan steps of 0.002 and 0.0005 em gave the same count. The comparison sweep excluded joints belonging to one assembly. For the transfer, I used the sampled SVG transforms from the factoring proof at every slider value from 250 to 500 and 0.001 em scan spacing. These are sampled geometric diagnostics, separate from screenshots and the [compositor's acceptance rules](../principles/motif-composition-contracts.md). They cannot determine how much contact a learner can comfortably follow.

## Prose over a continuous stage

**December 24, 2026 · Return note.** Source is the author's discussion after the
second math lab, from rendering and rewind through static representations,
followed by the request to address everything in the next pass. I checked the
current examples at `863d8271e`. The earlier conversation survives in
[the lab notes](2026-12-23-math-layout-lab.md#from-math-layout-to-connected-explanations),
[linked specimens](2026-12-23-linked-view-specimens.md) and
[reference tables](2026-12-23-reference-tables.md). Some earlier replies are
available only through those records. The parenthesis sketches were exploratory.
No curve, type weight, speed, staging or new reader has received visual approval.
The [single proposal](../2026-12-24-prose-and-stage.md) covers the whole discussion.

### What the author wants to read

The starting point was the [physics derivation](http://localhost:8000/experiments/mechanics-relations/#energy-from-momentum).
It preserves surrounding equations and reasons during a drag and has a
[static edition](http://localhost:8000/experiments/mechanics-relations/static.html#energy-from-momentum).
I initially suggested keeping the chain and moving the inspected equation along
it. The author changed the spatial relationship. **Left-aligned prose travels
in front. A slightly indented line stretches between passages and represents
the stage underneath.** As a passage crosses the stage it covers the drawing
and the stage fades. As the text clears, the stage comes back into focus and
the accompanying transformation runs over the length of that line. A completed
equation stays in the document. A copy travels into the next operation.

The author wants the text **more prominent than the stage**. My suggestion is
to keep the sentence readable above the action as long as possible. Let the
prose lead, let the equation command attention while inspected, then let the
next sentence take over. Try generous line height, quiet unified reading type,
legible lighter math, a thin line and one uninterrupted page. Compare at real
reading size. Keep the restraint of the [Solve x and FTC references](2026-12-24-math-authoring-review.md#2-when-does-motion-help-explain-a-choice).
Controls, boxes, borders and an autoplay button around every interval could
compete with skimming. The previous [compressed handoff was rejected](../2026-10-29-document-theater-ui.md#readable-context-across-generous-spacing).
The accepted treatment keeps a complete explanation readable during the exchange.
Here the foreground changes, so protect that reading test while reversing which
surface yields. Keep the [physics records crisp](../threads/2026-09-16-inset-equation-fenceposts.md)
where stage and document coincide.

**When arranging the first exchange**, separate coverage, attention and
mathematical progress. Can someone skim just the sentences, then slowly reverse
the moment a working copy leaves its written origin? Check that quiet context
never becomes illegible, a paragraph never obscures the decisive change and a
partial drawing never becomes a written equality. Test the first and last
paragraph as well as the middle. Decide how long to hold the result and whether
the rail itself needs a grip. The author liked dragging and natural scrolling.
I would let both seek the same position. Length buys scroll distance. Time in
seconds also depends on reader speed or the selected play rate.

### Outline, return and changes of scale

The author sees natural fast scrolling, a TOC, configurable line length,
collapsible nested animations and several readings of an animation on one page.
I suggested treating detail, motion and pacing as independent choices. A skim
can land directly on a result. Play, drag, jump, step, pause on a symbol, reveal
smaller steps or hide an answer for practice should all keep their place. One
reading can span a compact outline, reference sheet, static list, narrated
derivation and detailed tutorial. A small outline might show relative lengths
or even follow a live step. The rail can collapse to ordinary spacing while
definitions, links and comparisons remain usable.

**When unfolding a step**, try the physics substitution, squaring and
cancellation sequence. Explain why the denominator is squared, then open a
definition inside that explanation. On two returns, recover the original
occurrence, paused instant, reading offset and keyboard focus, including after
reflow or a direct link. The [energy review](2026-09-17-chain-first-energy-review.md#try-the-exemplar)
distinguishes a genuinely shared intermediate state from two stories sharing
only endpoints. Reuse a named correspondence or restore the saved parent.
Equal percentages can mean different mathematics. Preserve the prior
[scroll and detour work](2026-10-01-discourse-scrolltelling-next-step.md#split-view-reuse-revision)
and its separate outstanding review.

**When repeating an explanation**, try completing the square in a quadratic,
a Gaussian, the normal distribution, a conic and an optimization problem.
Carry the actual operands and assumptions into a reusable explanation. Can
one view be a magnified live detail, one a frozen record and one a slower
replay? Can an experienced student open an omitted reason on demand? Keep
spatial scale, duration and conceptual resolution separate. The earlier
[teachers and books note](2026-12-23-math-layout-lab.md#teachers-books-and-generated-tutorials)
supplies the curriculum context. Different books can introduce the same object
in different orders, with independent bookmarks and reciprocal references.

### What stays on paper

The author asked whether dense graphs, code and definitions deserve static
representations. My suggestion is to choose the evidence worth keeping, which
may span several moments. Prose, a permanent illustration and a transformation
can each be useful alone. Several passages can share one reference. A single
definition may warrant no movement.

| When returning to | What remains available | What should be easier to understand in motion |
| --- | --- | --- |
| A supply shift | Both curves, axes, labels, original and new equilibria | Follow a change along demand. Can the reader distinguish a shift from a movement along a curve? |
| A function or program | The full listing with stable line references, a short trace for a chosen input | Follow execution, changing variables, control flow and the return value. Can a line open its explanation and return? |
| A definition | The exact statement, conditions, symbols, example and near miss | Construct an example or violate one hypothesis. Can the reader identify the failed condition with motion off? |
| An algorithm, matrix or diagram | Pseudocode and data, labeled entries or a complete diagram | Follow a sift, a row becoming a block, or a dependency forming. Can the final edit be explained from the static evidence? |
| A derivation or reference table | Equations, reasons, selected contrasts and exceptions | Trace ancestry, inspect the first mismatch or replay just one change. Can the same distinction support a diff, cloze and transfer question? |

**When choosing the static edition**, try a narrow screen, print, keyboard,
reduced motion and a page without script. Can someone recover the comparison
without playing the last frame? Return to [one market across models](2026-12-23-math-layout-lab.md#one-familiar-graph-through-a-whole-subject)
and [one graph that stays still](2026-12-23-linked-view-specimens.md#a-graph-that-knows-when-to-stay-still).
The trace of a rewritten equation need not move a graph of the same function.

### What a hand can discover

The author suggested “jittering the tokens in focus,” showing nesting with 3D
transforms and making the parentheses in $f(x)$ “contain x, physically.”
I suggested a small coordinated tug and settle. Continuous shaking could read
as an error. Depth can show enclosure while shared movement reveals relationships
that cross it. Keep lesson time still during a reader's inspection. Release
restores exactly that frame. A gesture belongs to that visit. An authored cue
must reproduce on direct seek and reversal. Provide stationary, keyboard and
flat alternatives for readers who prefer them.

- **When inspecting syntax**, touch the $j$ in $x_j$ in
  $y_i=\sum_{j=1}^n a_{ij}x_j$. Can the counter and both references respond
  together while $i$ and an unrelated $j$ stay still? Try $i$, then expand the
  sum, then follow a coefficient into prose, a table and a graph. Connect the
  [seven readings](http://127.0.0.1:8217/experiments/math-layout/night.html?view=indices)
  to [reading a symbol in context](2026-12-23-math-layout-lab.md#reading-a-symbol-in-context).
  A single mark may be a numerator member, function argument, substitution
  match and graph quantity at once. Keep the initial page quiet.
- **When drawing a function**, try $f(x)$ and $f(g(h(x)))$ at rest. Can a
  reader see which name and parentheses belong together? Compare space, curl
  and bounded size reduction. The [composition example](../../../src/experiments/math-layout/course/composition.ts)
  currently uses literal parentheses in rows. The [sized enclosure](../../../src/experiments/math-layout/face/stretch.ts)
  has a different layout path. Test $f(x)+1$ beside $f(x+1)$ as a change of
  scope, with no claim that these expressions are equal in general. A declared
  product $a(x)$ can look like a call. Only the declared meaning licenses the
  behavior. Explore approaching, receiving and releasing an input, including
  a fraction. My anticipation sketch could suggest an empty call too early.
  Compare the existing [outside-in reception rule](../principles/animation-design-diagnostic-language.md#motion-routing-and-reception-defaults)
  before deciding what to keep.
- **When separating layers**, compare $(\sum_j x_j)^2$ with $\sum_j x_j^2$.
  Which base lifts when inspecting the exponent? Try the roof, division,
  numerator, denominator and operands of $\sqrt{(x+1)^2/(a+b)}$. Can the reader
  tilt the structure, select an inner part and return without slipping anchors
  or changing the math? The [matrix stack](http://127.0.0.1:8217/experiments/math-layout/night.html?view=depth-box&at=1000)
  already turns CSS layers while keeping numbers upright. Try simple transforms
  first. Keep WebGL available for graphics needing a real camera.

My other physical analogies were shelter under a radical, separation by a
fraction rule, attachment of a power, binding by a sum, confinement by absolute
value bars, gathering by a brace and balance at equality. **When a motif comes
up**, check its meaning against an unfamiliar case and a still reading. A
metaphor that changes mathematical scope or hides a sign fails. For parent
changes, recover the [reservation and transfer analysis](#how-a-symbol-can-change-parents)
and the [same-width fraction failure](#a-thirty-second-demonstration). Space
is part of the move. A parent can hold a vacancy, release it, receive a child
or stay the same size while its interior changes.

### Repetition, optical size and rewind

The author values a lighter face, low processing cost for rewind and repeat
appearances at different scales. These are four separate questions.

1. **When changing size**, compare a spatial zoom with $x^{x^x}$. KP Equation
   uses [script alternates](https://learn.microsoft.com/en-us/typography/opentype/spec/features_pt#tag-ssty)
   from [Latin Modern Math](../../../src/assets/fonts/kp-equation/README.md).
   At 100%, 70% and 50%, the respective italic x advances are 0.572, 0.4536
   and 0.396 em. In font units their ink widths before scaling are 498, 535
   and 589. In this subset 186 of 246 base forms, including all 77 variable
   forms, have two alternates. Digits, Greek letters and some punctuation
   change too. Plus, minus and equals keep their drawings. Operator variants,
   assemblies and italic corrections are separate effects. Of the 186 families,
   only 21 share an SVG command sequence at all three sizes. Even that does
   not establish compatible control points. Can a superscript become a
   coefficient smoothly while keeping both real endpoints? I suggested a
   compatible variable design for optical size, weight, width and slant.
   Try thin body type and sturdier small scripts before committing to a face.
2. **When repeating a drawing**, compare shared glyphs in `<defs>`, a whole
   `<symbol>` with a viewBox and per-occurrence `<use>` against retained paths.
   [Updates to a shared source](https://www.w3.org/TR/SVG2/struct.html#UseElement)
   can serve a live magnifier. A frozen record needs stable source geometry.
   For different times reuse the plan and static shapes with independently
   placed instances. Can selecting, hiding, jittering or rotating one copy
   leave its neighbors intact? Preserve each view's accessible reading.
3. **When optimizing many views**, count distinct layouts, motion samples
   and paints separately. In the [power grid](../../../src/experiments/math-layout/course/power-grid.ts)
   at `863d8271e`, 256 entries retained 2,528 marks from 23 glyph outlines.
   Grouping ordered roles, placements and box dimensions gave 35 groups.
   Omitting the box extents left six motion patterns for this fixture, matching
   the digit counts of $m,n,n-1$. I checked the local keys, roles, translations,
   scales and opacity against a representative at 1,001 positions. A small
   Node 26.15.1 probe gave median per-position costs of 0.221 ms versus
   0.011 ms over seven warmed sweeps, including a checksum. This was an
   exploratory in-memory comparison. No maintained benchmark, DOM update,
   browser rendering, grouping cost or general speedup is established by it.
   Reproduce against [the browser baseline](2026-12-24-math-authoring-review.md#costs-and-checks).
   Would the result survive a glyph, font, width, scale, content or timing
   change? Never infer general interchangeability from equal digit counts.
4. **When testing rewind**, use the [earlier comparison](2026-12-23-linked-view-specimens.md#a-fair-comparison).
   Prepare positions, hit areas and endpoints once per relevant layout.
   Outer flow, font changes, reparenting and real resizing can require browser
   measurements. Can a direct jump skip all intervening work, including after
   a change of width? Check cold setup, steady motion, disposal and actual
   browser work. The [two paints](http://127.0.0.1:8217/experiments/math-layout/night.html?view=two-paints&at=910)
   already share a sample. A pinned snapshot, a second live view and an
   algebraic branch have three different responsibilities.

**When passing the result to another teacher**, recover [two books and a
tutor](2026-12-23-reference-tables.md#two-books-and-a-tutor). The earlier ambition
includes several input formats, meaning-preserving macros, dependencies,
intuitions, assessed distinctions, near-counterexamples and practice. Can a
teacher or model compose two explanations from one checked object, say what
was assumed, adapt the notation and follow a learner's question back to its
original moment? Keep [the longer subject and level list](2026-12-23-math-layout-lab.md#applied-mathematics-and-other-entrances)
available when choosing what to teach beyond the demonstrations.
