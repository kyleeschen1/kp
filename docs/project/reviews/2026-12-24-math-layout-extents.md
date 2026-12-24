# What changes when the same formula is typeset three ways?

Open [the nested radicals](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#nested)
and alternate Display and Inline. Look at the space between the two inner
roofs. KP and KaTeX agree on the overall width to three decimals in both
styles. In display, KP's top is 0.436 em lower and its bottom 0.204 em
higher than KaTeX's. At 30 px per em, that is about 19 px less total
height. MathJax also gives the outer root more height. I would inspect
nested radical clearance first. Width alone misses it entirely.

## How to read the numbers

Each absolute cell reads **width / rise / depth / baseline** in em.
Rise and depth are positive distances above and below the baseline.
The last number is the baseline's distance from the top of the shared
comparison surface. The two difference columns are **width / rise / depth**,
calculated before rounding. Negative numbers mean KP uses less space.
All baseline differences were zero at the measured precision. The sheet
deliberately aligns each engine on its baseline pin after measuring the
tallest member. This checks placement. It says little about alignment
*within* a fraction or script.

Only the original KP rendering of row 12 is unavailable. Its fixed
bracket glyphs run out above 3 em. See the separate
[assembled bracket experiment](http://127.0.0.1:8217/experiments/math-layout/night.html?view=enclosures).
The original gap stays explicit in both tables. Both references rendered
all twelve examples.

## Display

| Specimen | KP | KaTeX | MathJax | KP − KaTeX | KP − MathJax |
| --- | --- | --- | --- | --- | --- |
| [01 Reserved space](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#slot) | 7.221 / 1.427 / 0.769 / 1.916 | 7.221 / 1.427 / 0.769 / 1.916 | 7.344 / 1.456 / 0.769 / 1.916 | 0.000 / 0.000 / 0.000 | −0.123 / −0.030 / 0.001 |
| [02 Indexed radical](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#radical) | 3.933 / 1.881 / 1.119 / 2.408 | 3.906 / 1.902 / 1.137 / 2.408 | 4.191 / 1.948 / 1.112 / 2.408 | 0.027 / −0.021 / −0.018 | −0.257 / −0.067 / 0.007 |
| [03 Slanted bases](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#scripts) | 4.064 / 0.864 / 0.383 / 1.344 | 4.065 / 0.864 / 0.383 / 1.344 | 4.114 / 0.884 / 0.392 / 1.344 | −0.001 / 0.000 / 0.000 | −0.051 / −0.020 / −0.009 |
| [04 Nested fractions](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#fences) | 4.444 / 1.521 / 1.031 / 2.177 | 4.444 / 1.654 / 1.031 / 2.177 | 4.885 / 1.717 / 1.039 / 2.177 | 0.000 / −0.133 / 0.000 | −0.441 / −0.196 / −0.008 |
| [05 Two kinds of minus](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#minus) | 6.384 / 0.750 / 0.250 / 1.210 | 6.385 / 0.750 / 0.250 / 1.210 | 6.308 / 0.748 / 0.248 / 1.210 | −0.001 / 0.000 / 0.000 | 0.077 / 0.002 / 0.002 |
| [06 Operator limits](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#sum) | 2.714 / 1.492 / 1.181 / 2.111 | 2.715 / 1.651 / 1.278 / 2.111 | 2.949 / 1.563 / 1.195 / 2.111 | −0.001 / −0.159 / −0.096 | −0.236 / −0.071 / −0.014 |
| [07 Unequal cells](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#matrix) | 4.481 / 1.470 / 0.970 / 2.210 | 4.482 / 1.470 / 0.970 / 2.210 | 4.928 / 1.750 / 1.250 / 2.210 | −0.001 / 0.001 / 0.000 | −0.446 / −0.280 / −0.280 |
| [08 Repeated factors](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#growth) | 5.869 / 1.478 / 0.940 / 1.973 | 5.869 / 1.470 / 0.936 / 1.973 | 6.071 / 1.514 / 0.956 / 1.973 | 0.000 / 0.007 / 0.004 | −0.202 / −0.036 / −0.016 |
| [09 Nested radicals](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#nested) | 6.849 / 1.341 / 0.459 / 2.342 | 6.849 / 1.777 / 0.663 / 2.342 | 6.910 / 1.882 / 0.579 / 2.342 | 0.000 / −0.436 / −0.204 | −0.061 / −0.541 / −0.120 |
| [10 Scripts within scripts](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#tower) | 3.591 / 0.882 / 0.352 / 1.390 | 3.621 / 0.930 / 0.347 / 1.390 | 3.636 / 0.891 / 0.358 / 1.390 | −0.031 / −0.048 / 0.005 | −0.046 / −0.008 / −0.006 |
| [11 Continued fraction](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#continued) | 5.272 / 1.321 / 1.384 / 1.802 | 5.344 / 1.321 / 1.377 / 1.802 | 5.826 / 1.342 / 1.526 / 1.802 | −0.071 / 0.000 / 0.008 | −0.553 / −0.021 / −0.141 |
| [12 Beyond fixed sizes](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#stretch) | Gap | 3.460 / 2.050 / 1.550 / 2.610 | 3.415 / 2.150 / 1.650 / 2.610 | — | — |

## Inline

| Specimen | KP | KaTeX | MathJax | KP − KaTeX | KP − MathJax |
| --- | --- | --- | --- | --- | --- |
| [01 Reserved space](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#slot) | 5.893 / 1.010 / 0.403 / 1.504 | 5.893 / 1.010 / 0.403 / 1.504 | 6.036 / 1.044 / 0.404 / 1.504 | 0.000 / 0.000 / 0.000 | −0.144 / −0.034 / −0.001 |
| [02 Indexed radical](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#radical) | 2.819 / 1.185 / 0.615 / 1.711 | 2.807 / 1.203 / 0.637 / 1.711 | 3.077 / 1.251 / 0.610 / 1.711 | 0.013 / −0.018 / −0.022 | −0.257 / −0.066 / 0.005 |
| [03 Slanted bases](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#scripts) | 4.064 / 0.815 / 0.394 / 1.294 | 4.065 / 0.814 / 0.395 / 1.294 | 4.114 / 0.834 / 0.441 / 1.294 | −0.001 / 0.001 / −0.001 | −0.051 / −0.019 / −0.046 |
| [04 Nested fractions](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#fences) | 3.161 / 1.221 / 0.650 / 1.814 | 3.233 / 1.354 / 0.650 / 1.814 | 3.549 / 1.344 / 0.646 / 1.814 | −0.072 / −0.133 / 0.000 | −0.389 / −0.123 / 0.004 |
| [05 Two kinds of minus](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#minus) | 6.384 / 0.750 / 0.250 / 1.210 | 6.385 / 0.750 / 0.250 / 1.210 | 6.308 / 0.748 / 0.248 / 1.210 | −0.001 / 0.000 / 0.000 | 0.077 / 0.002 / 0.002 |
| [06 Operator limits](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#sum) | 3.255 / 0.750 / 0.386 / 1.264 | 3.272 / 0.804 / 0.345 / 1.264 | 3.529 / 0.790 / 0.385 / 1.264 | −0.017 / −0.054 / 0.041 | −0.274 / −0.040 / 0.001 |
| [07 Unequal cells](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#matrix) | 4.481 / 1.470 / 0.970 / 2.210 | 4.482 / 1.470 / 0.970 / 2.210 | 4.928 / 1.750 / 1.250 / 2.210 | −0.001 / 0.001 / 0.000 | −0.446 / −0.280 / −0.280 |
| [08 Repeated factors](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#growth) | 4.814 / 1.052 / 0.551 / 1.554 | 4.829 / 1.094 / 0.520 / 1.554 | 5.035 / 1.085 / 0.544 / 1.554 | −0.015 / −0.043 / 0.031 | −0.221 / −0.033 / 0.007 |
| [09 Nested radicals](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#nested) | 6.849 / 1.235 / 0.565 / 1.898 | 6.849 / 1.330 / 0.509 / 1.898 | 6.910 / 1.439 / 0.422 / 1.898 | 0.000 / −0.095 / 0.055 | −0.061 / −0.203 / 0.142 |
| [10 Scripts within scripts](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#tower) | 3.591 / 0.832 / 0.352 / 1.340 | 3.621 / 0.880 / 0.347 / 1.340 | 3.636 / 0.841 / 0.358 / 1.340 | −0.031 / −0.048 / 0.005 | −0.046 / −0.008 / −0.006 |
| [11 Continued fraction](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#continued) | 4.069 / 0.845 / 0.967 / 1.324 | 4.261 / 0.845 / 1.059 / 1.324 | 4.522 / 0.865 / 1.046 / 1.324 | −0.192 / −0.001 / −0.092 | −0.453 / −0.020 / −0.080 |
| [12 Beyond fixed sizes](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1&style=inline#stretch) | Gap | 3.460 / 2.050 / 1.550 / 2.610 | 3.415 / 2.150 / 1.650 / 2.610 | — | — |

## Closer inspection

| Rows | What to look at on the original sheet |
| --- | --- |
| 01, 05 | Overlay KP on KaTeX. Inspect the bar endpoints and the difference between a unary minus and subtraction. Similar outer measurements leave room for local spacing errors. |
| 02, 09 | Compare the short roof join near the index and the whitespace between the nested hooks. Narrow vertical clearance is most apparent in display 09. |
| 03, 10 | Check the italic f against its two scripts, then try the smallest script on a phone. Shape and legibility need a visual decision. |
| 04, 11 | In display 04 the width agrees with KaTeX while the outer power sits lower. In inline 11 KP is 0.192 em narrower than KaTeX. Inspect the smallest bar and the denominator below it. |
| 06 | Compare the lower limit with the adjacent fraction. Almost identical display widths conceal a 0.159 em difference in rise and a 0.096 em difference in depth against KaTeX. |
| 07, 12 | Compare row clearance around the fraction in 07. MathJax allows 0.280 em more above and below the baseline than KP. Reserve the third-row bracket decision for the isolated example. |
| 08 | Follow the two exponents through a style change. The reference fonts differ, and equal symbol names do not identify occurrences. |

## Reproduce

Run `npm run visual:math-layout -- --grep "typesetting extents"`.
The [probe](../../../tests/math-layout-typesetting.browser.spec.ts) reads the built
[sheet](../../../src/experiments/math-layout/entry.ts), checks each original
input against its [notation](../../../src/experiments/math-layout/cases.ts)
and prints the Markdown rows. It reads the outer KaTeX HTML struts and
the separate KP and MathJax SVG viewports after font readiness. All three
measure the inline box width. These are layout extents. No raster outline
or painted glyph bounds were measured. KaTeX and KP share font files and
metrics. MathJax uses New Computer Modern.

Two local runs produced identical rounded tables. Chromium 149.0.7827.55
reported MacIntel and device scale 1. Installed KaTeX 0.17.0 and MathJax
4.1.3. Each pass measured the 12 original rows in both styles with guides
and sources visible at 1440 × 900, 30 px per em. Each also repeated the
checks at 375 × 900, 22 px per em. There was no measured horizontal
overflow at those sizes. The largest observed difference between KP model
and viewport extents was below 0.016 CSS px across all four conditions.
The first three supplement rows inside the motion panel are excluded.

[Other lab measurements](2026-12-24-math-layout-measurements.md) ·
[Scope of the experiment](../2026-12-23-math-layout-overnight.md)
