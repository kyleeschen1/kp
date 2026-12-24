# What the math layout lab measured

These are local observations from the [overnight proposal](../2026-12-23-math-layout-overnight.md).
Review the pictures separately. Timing samples include whatever else was running
on the machine. No timing here is a release budget.

## A table with an empty row

[Try Reserve, Close and Transpose](http://127.0.0.1:8217/experiments/math-layout/night.html?view=vacant-row&at=400).
Run `npm run visual:math-layout -- --grep "vacant row|vacancy pass"`. The
[playback probe](../../../tests/math-layout-vacancy-probe.browser.spec.ts)
uses the built page, each engine alone, Chromium 149.0.7827.55, reported
platform MacIntel, device scale 1. The [registration check](../../../tests/math-layout-vacancy.browser.spec.ts)
shows both versions together.

KP and CSS receive the same 12 SVG cells containing 28 marks including
a fraction. Only nine cells start visible. Both prepare four layouts, use
the transposed layout as home, carry four cells outside that layout, then
return them. KP uses intrinsic box dimensions. Grid receives equivalent
baseline struts, batches four layouts, reads their placements, and inverts
the final positions for FLIP. One host plus 9 + 12 + 8 + 12 cells explains
Grid's 42 reads. Both also need a shared container width before preparation.
The count excludes that one measurement and browser-internal layout work.

| One run, milliseconds except counts | KP | Grid |
| --- | ---: | ---: |
| Initial placement and mounting, excluding creation of shared ink | 0.6 | 3.5 |
| Placement reads per preparation | 0 | 42 |
| Resize preparation at 375 px, down from 1260 px | 0.2 | 0.6 |
| Median / p95 frame interval | 16.7 / 16.8 | 16.7 / 17.7 |
| p95 synchronous input handler | 0.2 | 0.1 |
| Batch of 120 direct seeks | 3.7 | 2.8 |
| Observed style attribute mutations / child additions | 2491 / 396 | 2491 / 396 |
| Calls to monitored geometry APIs during playback | 0 | 0 |

121 input events advance once per animation frame from start to finish
and back. A second batch jumps by 431 thousandths modulo 1001 without
waiting for paint. Mutation counts cover the board in both phases,
including ownership changes. All original cell nodes survived. The probe
wraps `getBoundingClientRect`, `getClientRects`, `getBBox` and
`getComputedStyle` during playback. It cannot detect all synchronous work.
Frame intervals include the browser's refresh cadence. Time inside the
handler excludes asynchronous painting.

Eleven paired positions differed by at most 0.0344 CSS px in sampled
left edge or baseline at desktop width. The narrow comparison rechecked
baselines while carrying the row. An earlier run comparing serialized
transforms reported the same 2491 mutations per engine, with 16.7 / 17.6 ms
frame intervals for each and 6.1 / 5.9 ms batches respectively. Comparing
numeric poses now skips unchanged transforms before serialization and a
repeated seek causes zero board mutations. The mutation count did **not**
fall in the mixed workload. Neither run establishes a playback winner.
The concrete difference for this example is how each obtains placements.
