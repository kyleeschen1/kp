# Sharing a drawing and returning to a moment

[The question](2026-12-24-math-rendering-and-spacing.md#repetition-optical-size-and-rewind)
came from reading an equation at different sizes. Measurements below are local
observations in the built lab, Chromium 149.0.7827.55 on this Mac. A browser
trace measures work across the entire page. Timings vary, including across
successive runs. No numbers here are release budgets.

## What can a second view borrow?

[Pin an equation](http://127.0.0.1:8217/experiments/math-layout/course.html?view=scales&at=320)
while the second input is in flight. The pin takes the last complete statement
and its MathML reading. The outline, live view and magnifier receive the very
same pose array, calculated once. The replay uses the same plan and a different
clock. Try the other order. The label on the pinned reading still names its
original order. In a close-up a cut through a plus once left a minus-shaped
stroke. The lens now projects only complete glyphs inside its window. The
[checks](../../../tests/math-layout-scales.test.ts) follow both uses in both
orders at 1,001 times at three zooms. This covers our two compositions.

[Compare SVG techniques](http://127.0.0.1:8217/experiments/math-layout/course.html?view=use&at=500).
Click the second x in the first row. Try **An exponent with an exponent**.
Three different drawings appear even though every character is x. Each
placement has its own accessible name, local emphasis and optional clip.
A selected instance can inherit a custom property through the shadow tree.
A click on a whole-scene reference cannot use the event target alone to
identify a letter. The study reads one outer transform per pointer selection
and checks actual outlines in the prepared frame. The fixed copy has a
separate source. Mutating the moving symbol cannot advance it.

In each measured case 64 linked copies and one fixed copy use the same
geometry. Paths retain a separate d attribute per occurrence. Shared glyphs
reference optical outlines in defs, one use per occurrence. The shared scene
has one animated symbol, one fixed symbol and a use for each complete view.
The [pixel check](../../../tests/math-layout-use.browser.spec.ts) compares
the actual rendered tiles at endpoints and inside the motion. Edges have
small raster differences. We require integrated absolute RGB difference
under 0.5% of the equivalent dark area and every channel shift below 64/255.
The check includes color, local clipping and an unchanged frozen screenshot.

Run `npm run visual:math-layout -- --grep "shared SVG references|three scales"`
and `npm run visual:math-layout -- --grep "built SVG cost" --repeat-each 3`.
The [probe](../../../tests/math-layout-use-cost.browser.spec.ts) uses a
1320 × 1220 viewport. Attachment is the median of three runs of seven mounts
per case excluding layout, initial positioning and paint. Counts cover
authored path, use and symbol elements, excluding the browser's shadow trees.
Path characters count explicit d attributes in the live DOM. They do not
measure heap, bytes sent or decoded path storage.

| Content and technique | Drawing elements | Path characters | Attach ms | Restart ms |
| --- | ---: | ---: | ---: | ---: |
| One x, paths | 65 | 42,120 | 0.4 | 0.8 |
| One x, glyphs | 66 | 648 | 0.4 | 0.8 |
| One x, symbol | 69 | 1,296 | 0.4 | 0.8 |
| Three x sizes, paths | 195 | 129,285 | 0.5 | 0.9 |
| Three x sizes, glyphs | 198 | 1,989 | 0.6 | 1.2 |
| Three x sizes, symbol | 73 | 3,978 | 0.4 | 0.8 |
| Composition, paths | 1,495 | 531,830 | 2.3 | 4.0 |
| Composition, glyphs | 1,503 | 3,007 | 2.6 | 5.2 |
| Composition, symbol | 113 | 16,364 | 0.5 | 1.6 |

Restart includes replacing a drawing, planning and the first sample. Playback
uses 60 forward and backward rAF steps, 120 unpainted jumps and five separate
seeks under mutation observation. No monitored geometry read, replacement
or redundant SVG write occurred on repeated seeks. A separate 41-position
[Chrome trace](../../../tests/math-layout-trace.ts) records complete events.
Report each category separately. Durations overlap across threads and raster
work can outlive a frame. Ranges below span the three runs.

| Composition | SVG writes over five seeks | 120 jumps ms | p95 frame interval ms | Paint ms | Layout ms | RasterTask ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Paths | 10,048 | 110.6–114.7 | 17.6 | 25.9–26.9 | 13.2–13.8 | 64.0–95.4 |
| Glyphs | 10,048 | 109.3–118.2 | 17.6 | 44.8–59.5 | 16.5–23.8 | 58.0–113.9 |
| Symbol | 157 | 51.6–75.1 | 17.6–17.7 | 25.5–37.6 | 12.9–22.2 | 55.4–117.2 |

**Keep separate paths for independent motion.** One glyph reference per mark
substantially reduced repeated path data but cost more paint here. For a large
group locked to one time, a whole symbol cut writes 64-fold and lowered jump
cost. It still needs instance-aware hit testing and accessible labels. One
interval exceeded 25 ms in the last symbol run. Nothing here establishes a
frame-rate win, a memory saving or browser parity. For the three different
views of the article I kept the shared sample and independent SVGs. That
allows the lens to omit a partial glyph without touching the whole equation.

## Which uses of a power can move together?

[Try one row](http://127.0.0.1:8217/experiments/math-layout/course.html?view=reuse&scope=row&at=500)
and then all 256. Change **Timing** to **By cell**. Change the variable to y
and try KP Mono. Look for the same reference to the held power in the text,
the formula and the highlighted entry. The two faces use their own outlines
and measured advances, with KP Equation's script rules in both. The Mono
experiment covers only these [13 shapes](../../../src/assets/fonts/README.md).

The [pool](../../../src/experiments/math-layout/studies/power-pool.ts) handles
only the two declared monomial transitions. Each copy retains the correct
letters, digits, local addresses and accessible reading. For this sampler
the ordered roles, centered positions, scales, levels and transition links
determine the trajectory. A layout also needs the dimensions of all three
written states. That distinction reproduces **6 motions, 35 layouts, 80
prepared parts, 23 unique outlines and 2,528 placements**. The Mono face
with the same variable and natural gap needs 37 layouts and 13 outlines.
The [test](../../../tests/math-layout-reuse.test.ts) compares every key,
role, position, scale and opacity in all 256 entries at 1,001 times with
the original sampler. This does not qualify unrelated motifs, assemblies
or optical changes for the same equivalence.

An edition includes the binding and revision. A changed face fingerprint,
table size or exact gap gets a different presentation. Each source retains
up to two warm presentations of its current revision. Dropping the older
one leaves already open readers intact. Tests reject an older revision,
conflicting binding, invalid measurement and reuse after release. Even a gap
one machine epsilon away misses. Only samples at equal time on the same
motion are reused within one frame. A second table can read the same plan
independently. No server or long-lived global cache is involved.

Run `npm run visual:math-layout -- --grep "built power table compares|built power reuse cost|reused power entries"`.
The [original control](../../../tests/math-layout-pressure.browser.spec.ts)
again changed 8, 151 or 2,528 marks for a cell, row or all. Median event
times were 0.1, 0.3 and 2.4 ms. Its 24 files measured 181,682 gzip bytes,
up from the [earlier 173,037](2026-12-24-math-authoring-review.md#costs-and-checks).
The lab's common entry now lists more studies.

Here is a paired [built run](../../../tests/math-layout-reuse.browser.spec.ts)
at 1280 × 905. Both use identical retained SVG path updates. The direct
control prepares individual proofs and samples them separately. Reuse
also formats identical glyph transforms once per frame in synchronized
groups. The reader seeks forward, interrupts, backs up and goes forward
again across 60 rAF ticks. Batch time covers 120 direct seeks without
waiting for paint. The sample count is at the midpoint.

| Active and timing | Direct / shared samples | Median event ms | p95 event ms | Batch ms | Distinct marks changed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Cell together | 1 / 1 | 0.1 / 0.1 | 0.3 / 0.2 | 5.4 / 3.6 | 8 |
| Cell offset | 1 / 1 | 0.1 / 0.1 | 0.2 / 0.2 | 3.8 / 4.0 | 8 |
| Row together | 16 / 3 | 0.2 / 0.2 | 0.3 / 0.3 | 17.6 / 14.8 | 151 |
| Row offset | 16 / 16 | 0.2 / 0.2 | 0.3 / 0.3 | 17.3 / 17.5 | 151 |
| All together | 256 / 6 | 2.2 / 1.5 | 3.0 / 2.2 | 256.4 / 212.3 | 2,528 |
| All offset | 256 / 256 | 2.6 / 2.3 | 3.8 / 3.0 | 274.8 / 280.8 | 2,528 |

The median of five cold table preparations was 15.2 / 3.8 ms. A warm
lookup rounded to 0 ms at browser timer resolution. Remounting still
cost 5.1 ms on the warm path. No monitored synchronous geometry reads,
out-of-scope writes, redundant seeks or lost nodes were observed. All
synchronized samples still issued 19,248 SVG writes across six test jumps.
The separate traces saw 80 Paint events at 68.52 / 62.56 ms total and
40 Layout events at 69.91 / 68.78 ms. All p95 frame intervals were below
18 ms in this pass. In the first comparison the offset lookup slowed the
120 jumps from 326.1 to 340.7 ms with two intervals over 25 ms. That result
prompted the direct sampling path for disjoint instants. The same run's
synchronized samples without string reuse took 246.3 against 267.5 ms.

**Keep selective playback first.** Warm layouts and synchronized sampling
help the large repeated case. Avoid pooling samples when all times differ.
The result gives no broad paint or frame-rate guarantee. The old grid's
coefficient can still cross the base during a split. This benchmark preserves
that transition for comparison. The [optical candidate](http://127.0.0.1:8217/experiments/math-layout/course.html?view=optical&at=640)
is a separate decision.
