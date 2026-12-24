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

## How much does a rewind save?

[Jump into exchange 24](http://127.0.0.1:8217/experiments/math-layout/course.html?view=rewind&mode=prepared&step=23500).
Reverse, fold the sum, change its type size, jump several exchanges and
unfold it. The last requested position is drawn once. Each new position
needs two adjacent orders of the same eight terms. Getting there from the
opening or from the final line takes the same calculation. The seven pluses
keep their places between the terms. The [arithmetic and clearance tests](../../../tests/math-layout-rewind.test.ts)
include a wider coefficient. The three readings differ only in how they get
those endpoints.

- Prepared ships the orders, positions and outlines as one small module.
- Retained endpoints reads the same input, typesets it and computes the
  orders on opening. Both KP methods use font units. Neither has to measure
  again when the type changes.
- Browser placements lays out all 29 orders in one hidden set of rows.
  These are inline boxes sized by the same KP metrics. This isolates the
  cost and rounding of browser placement. It is a favorable control with
  one batched measurement, quite different from asking for every glyph
  rectangle on every frame. A change of type size repeats the batch.

The [interaction check](../../../tests/math-layout-rewind.browser.spec.ts)
compares 116 samples at 18 px. Prepared and retained positions agreed
exactly. The largest difference for the browser control was 0.071 px.
Turning the page invisible and back is a simulated visibility event in
that test. It also exercises a persisted pagehide, a real viewport resize,
reduced motion, URL reentry and disposal. It does not measure a tab being
evicted by the OS.

Run `npm run visual:math-layout -- --grep "folded rewind|hidden rewind"`
and `npm run visual:math-layout -- --grep "built rewind cost" --repeat-each 3`.
The [built comparison](../../../tests/math-layout-rewind-cost.browser.spec.ts)
uses fresh browser contexts at 1260 × 905, in the order shown. Each gzip
total adds the compressed files actually requested, level 9, excluding
headers. The prepared data accounts for **3,627** of those bytes. A chunk
check excludes the parser, typesetter and font modules there, and both
reference engines everywhere in this experiment. Medians of three runs
on loopback are sensitive to warm disk caches and to the course entry.

| Startup | Files | Gzip bytes | Dynamic import ms | Read ms | Typeset ms | Place and check ms | Reads | Mount ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Prepared | 15 | 24,781 | 3.6 | 0 | 0 | 0.3 | 0 | 6.3 |
| Retained | 22 | 186,988 | 39.6 | 1.2 | 1.5 | 0.7 | 0 | 2.2 |
| Browser | 22 | 186,988 | 38.5 | 1.1 | 1.8 | 2.4 | 436 | 3.1 |

Import covers the data or authoring module after the common reader loads.
Mount includes initial positioning and control setup, excluding subsequent
paint. Its range for prepared was 2.9–11 ms. Resizing to 44 px triggered
436 further position reads and 2–3.1 ms of placement work only for the
browser path. The other two change the CSS size. All still incur browser
layout for the new size.

Each run interleaves 120 forward, backward and distant slider requests,
one per animation frame. The first repeats the initial pose. **119 changes,
447 group updates and 619 SVG attribute writes** were identical for all
three methods. A repeated position added zero writes. All 15 groups and 25
paths survived. Including 400 additional unpainted jumps gave 6,702 writes
per run, confirmed with a mutation observer. No instrumented geometry API
was called while seeking. The browser still does its own layout and paint.

| Reading | 10k position samples ms | 400 jumps ms | p95 handler ms | p95 frame interval ms | Paint ms | Layout ms | RasterTask ms | Dropped / begun |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Prepared | 1.2 | 11.4–12.1 | 0.2 | 17.3–17.6 | 5.57–7.67 | 3.70–5.36 | 19.31–27.78 | 0 / 125 |
| Retained | 1.5–1.7 | 11.2–12.9 | 0.2–0.3 | 17.5–17.6 | 6.30–6.44 | 4.38–4.46 | 20.83–23.34 | 3 / 126 |
| Browser | 1.3–8.5 | 11.8–15.9 | 0.2–0.3 | 17.5–17.6 | 6.33–6.78 | 4.33–4.68 | 21.05–68.05 | 1 / 126 |

Sampling times are the range of medians of seven short runs, including a
checksum. Timers round in tenths of a millisecond. No untraced interval
exceeded 25 ms. Paint through dropped frames come from a **separate** trace
of 41 positions forward and back. The last column totals Chrome DroppedFrame
and BeginFrame events over three traces. The trace has overhead, covers the
whole page, and can include the start and end of unrelated frame work.
One 68 ms raster total is especially noisy. These counts cannot establish
an advantage in smoothness.

After garbage collection the median used JS heap before seeking, afterward
and after disposal and removing the lesson was **2.26 / 2.49 / 2.42 MB**
prepared, **3.35 / 3.57 / 3.43 MB** retained and **3.36 / 3.57 / 3.44 MB**
browser. A separate allocation sample during 2,048 seeks estimated 11.3–11.6
MB including short-lived objects and controls for each method. Listeners
stayed at 78 during playback and fell to 35 on removal. The module cache,
course shell, test harness and compiled code can remain. This does not
measure GPU memory or establish a leak-free long session.

**Keep prepared playback for fixed, frequently visited material.** The
strong saving here is avoiding the authoring payload and initial work.
Live editing can keep endpoints and get the same direct return behavior.
Even the careful browser control can rewind cheaply once it has positions.
Use it when a host actually controls placement. The [earlier slot trial](2026-12-24-math-layout-measurements.md)
used a different formula and rebuilt control. Its costs cannot be subtracted
from this run to claim a speedup. Article scrolling and pointer selection
still need outer geometry. None of this removes the cost of repainting ink.
