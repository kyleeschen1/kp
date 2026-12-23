# Math layout lab

The user asked for a page of adversarial examples with KaTeX and MathJax
comparisons. Can a small KP layout experiment place familiar notation well
enough to make the remaining differences worth investigating?

Use one local experiment at `/experiments/math-layout/`. A fixed set of
notation fixtures owns the input. Derive TeX for both reference engines and
place glyphs independently in SVG using the metrics shipped with KaTeX.
Compare spacing, alignment, sizes and limits at equal nominal em sizes.
Let the reviewer inspect one reserved numerator slot and scrub its release.
Check the calculations, real rendering, failure reporting, desktop and
narrow reading before stopping for visual review.

Keep this a single reversible development page, its dependency and its
checks. Preserve the production reader, lesson sources, semantic contracts
and native KaTeX compositor. No general TeX frontend, new public renderer,
multi-domain runtime, promotion or publishing. The experiment tests
typesetting choices and one geometric constraint. A human still needs to
judge legibility, rhythm and the usefulness of owning more layout.

## Review

Run `npm run dev:math-layout` and [open the sheet](http://127.0.0.1:8217/experiments/math-layout/).
The 12 cases have two additional states under the numerator test.

- Turn on **Guides** and **Overlay KP**. The coral layer is the prototype
  anchored to the reference baseline and left edge. Compare the indexed root,
  summation limits and matrix row spacing. Switch between display and inline.
- In case 01 scrub to **Hold**, then **Release**. Check whether you can follow
  the denominator while the bar contracts. [Compare the two static states](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#hold).
- In case 12 the prototype reports a missing assembled delimiter. Both
  references can draw a three-row matrix. The prototype deliberately stops at
  the largest fixed bracket.

## Observations

In Chromium at 30 px, the first display expression measured 7.22 em wide
in KP and KaTeX and 7.34 em in MathJax. A phantom numerator preserved those
widths. An empty numerator reduced them to 6.07, 6.07 and 6.20 em respectively.
Both reference engines can therefore provide these static endpoints. The
KP animation uses retained SVG marks and one existing reader clock. Only KP
animates. No reference-engine animation cost comparison was made.

KaTeX HTML and MathJax SVG rendered all specimens. KP reads KaTeX font
metrics directly and computes its own placements. The indexed root sits
higher in KP, and the MathJax matrix leaves more room between rows. These
differences reflect font and layout choices. The cases do not establish
general typography quality or justify replacing a production typesetter.
MathJax 4.1.3 is a local development dependency. Its combined component
adds approximately 1.85 MB uncompressed to this experiment's build.

`npm run visual:math-layout` builds the isolated page and exercises Chromium
on the local development and built copies, including a 390 px viewport.
The inline adapter requires a single complete SVG because line breaking
initially split equations at operators. A separate check catches an absent
MathJax component. Synchronous scrub observations cover SVG mutations and
`getBoundingClientRect` calls only. The comparison measures its guides after
typesetting. No browser-wide layout or timing claim follows.

`npm run test:math-layout`, `npm run typecheck:math-layout`,
`npm run typecheck` and `npm run check:architecture` passed. The full type
check initially exposed unchecked Git ref fields. The separate repair
reuses the parser and regression from `a4978530b` and passed
`npm run test:git-hygiene`.
