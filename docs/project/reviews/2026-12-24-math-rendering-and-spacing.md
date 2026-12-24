# When a group leaves a fraction, what happens to the space?

**Math rendering review · December 24, 2026 · Revision `fcda79754ad8`**

KP can typeset a substantial set of expressions independently, move individual occurrences, keep a fraction together and transfer a label between views. The most consequential limitation shows up when the surrounding math has to change shape while a group changes parents. The group and the structure it leaves can each arrive at exactly the right place and still cut through each other on the way.

These are findings and design suggestions for the [lab](http://127.0.0.1:8217/experiments/math-layout/course.html). The [second round](2026-12-24-math-authoring-review.md) remains under visual review. Run `npm run dev:math-layout` if the local links are unavailable. The intermediate links assume normal motion settings. Reduced motion can snap to a reading stop.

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
