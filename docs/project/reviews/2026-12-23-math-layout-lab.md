# Math layout lab

The user asked for a page of adversarial examples with KaTeX and MathJax
comparisons. Can a small KP layout experiment place familiar notation well
enough to make the remaining differences worth investigating?

**Resume here.** [Play the accepted case](http://127.0.0.1:8217/experiments/math-layout/#distribution)
from Restore. Open [the expanded eight-hour proposal](../2026-12-23-math-layout-overnight.md),
[linked view specimens](2026-12-23-linked-view-specimens.md) or
[reference tables](2026-12-23-reference-tables.md). The [review evidence](#review-the-second-factor)
and [broader brainstorm](#from-math-layout-to-connected-explanations) follow.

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
The 12 cases now have three additional static states under the numerator test.

- Turn on **Guides** and **Overlay KP**. The coral layer is the prototype
  anchored to the reference baseline and left edge. Compare the indexed root,
  summation limits and matrix row spacing. Switch between display and inline.
- In case 01 scrub to **Hold**, then **Release**. Check whether you can follow
  the denominator while the bar contracts. [Compare the two static states](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#hold).
- In case 12 the prototype reports a missing assembled delimiter. Both
  references can draw a three-row matrix. The prototype deliberately stops at
  the largest fixed bracket.

### Review the second factor

23 December 2026 · The author responded “perfect” to the case 01 review
at `e5b9a9a96`. Treat this as visual acceptance of that example alone.
The teaching effect, other examples and production use remain open.

1. [Open the restored fraction](http://127.0.0.1:8217/experiments/math-layout/#distribution).
   Read the static rule beside it. Press **Play**. Which part explains
   why the factor has to reach both terms?
2. Press **Reverse** while the second $a$ is moving. Pause or scrub
   a little past halfway from **Restore** to **Distribute**, when the
   second $a$ is above the inner plus. Does the second $a$ seem to
   come from the first? Do the parentheses disappear at the right moment?
   Can you keep track of $d+1$ and $+z$ while the bar changes width?
3. Try **Original → Hold → Release**. The incomplete fraction is a
   spacing experiment. Playing on from **Release** reopens the space
   before the numerator returns. With reduced motion, **Next**, **Back**
   and the slider go directly to checkpoints. Switch to **Inline** to
   repeat the comparison with smaller symbols. [Row 01c with guides](http://127.0.0.1:8217/experiments/math-layout/?guides=1&source=1#distributed)
   shows the full result in all three engines.

**What the lab now checks.** The [numerator fixture](../../../src/experiments/math-layout/distribution.ts)
binds two ordered expressions to the existing distribution checker.
Both targets descend from the same factor. The first reuses its visible
mark. Only the second needs another SVG text element. The [motion sampler](../../../src/experiments/math-layout/slot-motion.ts)
uses the existing distribution timing profile and a path over the first
addend and inner plus. The slot and the outer equation remain local
fixture responsibilities. The checker validates the numerator rewrite.
The same surrounding expression and the condition $d\ne -1$ are supplied
explicitly. KaTeX and MathJax remain static comparisons.

During frame inspection the first split produced a briefly heavy double
contour. The copy now becomes legible as it separates from the moving
source. The parentheses withdraw with that same change so the grouping
is still visible before the second factor takes over. This choice and
the copper emphasis are provisional. The visual question is whether
following the change adds anything to reading the pair alone.

**Evidence.** [Unit checks](../../../tests/math-layout.test.ts) exercise
the two descendants and their shared source, swapped or missing bindings,
restoration, the unchanged context and natural endpoints. [Chromium checks](../../../tests/math-layout.browser.spec.ts)
compare the rendered marks with the static KP endpoints relative to the
baseline, exercise direction changes, interruptions and direct seeks,
and cover keyboard, reduced motion, display, inline and a 390 px viewport.
In the synchronous scrub probe only SVG transforms and opacity changed
inside the moving equation, with no `getBoundingClientRect` calls. Layout
and typesetting happen at preparation. Inspection guides still use
measurements. These observations do not measure browser-wide paint
cost or establish learning, cross-browser parity or renderer promotion.

The focused commands in the [experiment](#where-the-second-a-comes-from)
passed, including eight Chromium checks. The full test suite, type checks
and application build also passed. The lab's comparison script totals
355.83 kB (104.51 kB gzip) in the isolated build, with MathJax separate.
The application manifest has no lab entry. Regenerating the equation
reachability graph changed only the scanned file count. Nine files
predated this extension and two came from it. All 68 roots stayed the same.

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

## From math layout to connected explanations

23 December 2026 · Plan and return. The author asked to remember that
**we were working on math layout**. We began by asking whether nested
expressions leave individual marks free to move. We ended up asking
what a teacher could do with the same objects across books, animations,
reference tables and practice.

**A question worth keeping.** If someone pauses over the second $a$ in
$ab+ac$ and asks *where did that come from?*, can the animation, a rule
in a reference table, a teacher's explanation and a question on a
flashcard all point to the very same step? Each can ask something different
of the learner. Each needs to know exactly which $a$ they meant.

| To pick up a question | Return to |
| --- | --- |
| Where did the math work stop? | [Initial lab](#where-we-stopped) · [Fraction review](#review-the-second-factor) |
| What can move and still mean the same thing? | [Motion, graphs and 3D](#meaning-and-movement) · [Nested objects and blocks](#objects-that-open-into-other-objects) |
| How do I learn to read this? | [Syntax](#reading-a-symbol-in-context) · [Spotting a pattern](#seeing-why-a-pattern-fits) · [Diffs and cards](#tables-differences-and-practice) |
| How could different teachers reuse it? | [Books, course choices and LLMs](#teachers-books-and-generated-tutorials) · [Economics](#one-familiar-graph-through-a-whole-subject) · [Other subjects](#applied-mathematics-and-other-entrances) |

**Provenance and scope.** This is a synthesis of the author's requests,
the ensuing design discussion, and the local December 23 handoff
`kp_adversarial_layout_demo_handoff.md`, especially §3A. Some earlier
exchanges are available in summary. The inbox copy remains local, so the
reasoning needed for a return is recorded here. The author's interests
are identified below. Examples, tests and design choices offered in
reply are possibilities unless separately accepted. No learner observations,
curriculum commitment or renderer decision came out of the brainstorm.
The proposal concerns this lab alone. Leave the [checkout's active work](../threads/co-creative-practice.md)
and the [separate teaching reviews][teaching-roadmap] in place.

### Where we stopped

The author liked the [comparison sheet](http://127.0.0.1:8217/experiments/math-layout/#slot)
at `0ff8ea6b3`. The original sequence ended at **Release**. The lifted
numerator still existed and the incomplete fraction was a temporary
display. The handoff also imagined restoring the expression and
distributing the numerator. [That extension is now ready for review](#review-the-second-factor).

- **Nested to compute, flat to move.** The [fixed notation](../../../src/experiments/math-layout/cases.ts)
  feeds TeX to both comparison engines and [recursive layout](../../../src/experiments/math-layout/layout.ts)
  to KP. [KP's SVG](../../../src/experiments/math-layout/ink.ts) has one direct
  child per glyph or rule. Every painted mark can receive its own transform.
  Only case 01 has motion. A path such as a numerator's character position
  suffices while the structure stays put. Inserting a second $a$ exposes
  why those paths alone cannot tell a learner what became of the first.
- **An earlier idea bears directly on this.** The [distribution checker](../../../src/semantic/structured-expression-rewrite.ts)
  already returns one-to-many lineage and preservation. Its [existing test](../../../tests/structured-expression-rewrite.test.ts)
  uses precisely $a(b+c)\to ab+ac$. The [inspection exemplar](2026-09-29-symbolic-inspection-exemplar.md)
  follows occurrences both ways in a different equation. Its visual treatment
  is still unaccepted. Its audit distinguishes a declared law from checks.
  The next experiment connected that mathematical evidence to this lab's
  marks so someone can see the relationship.
- **What changed our priorities within the lab.** Both references already
  hold space with a phantom and release it. See [measurements](#observations).
  The interesting question became what survives a change in mathematical
  structure. Tall assembled brackets, the indexed radical and spacing
  differences remain real typography questions. The comparison has yet to
  establish a playback advantage over measured endpoints. The production
  [native KaTeX path](2026-09-29-symbolic-inspection-baseline.md) remains intact.

### Meaning and movement

The author wants “just one structure” annotated with IDs, several ways in
and many projections out, including semantically preserving macros. They
want to follow the **genealogy of symbols** as expressions change. They
also asked how far ordinary browser motion can take fractions, radicals,
equation slides, commutative diagrams, edges joining symbols and labels
traveling between graphs and equations. They welcomed CSS 3D transforms
and WebGL for graphics that merit them.

**Working hypothesis.** Parse each input through its domain owner and
retain source spans, conventions, assumptions and unresolved ambiguities.
Project the resolved structure into notation, prose, code, diagrams or
a problem wherever a binding exists. A visual TeX string alone may leave
meaning undecidable. The comparison engines still parse their TeX.
Distinguish a change in notation or an expanded macro from a rewrite that
needs a law and conditions. Keep bindings safe when names change.

An object, one occurrence in a revision, a visible instance and a reusable
glyph resource can all have different lifetimes. A symbol may belong to
several groups. A layout parent, a visible enclosure, stacking order and
semantic membership answer different questions. [Existing correspondence](../../../src/semantic/correspondence.ts)
distinguishes preservation, role change, branching, combination, introduction,
removal and visual artifacts. Two projections can show the same referent
at once. Following derivation backward needn't undo the algebra or imply
the transformation is invertible.

**When deciding what motion should cost**, try the following distinctions.

| What the learner follows | Test to bring back |
| --- | --- |
| A retained mark or group | Prepare natural layouts when the expression, font or available space changes. Sample position, rotation, scale and presence from the shared clock. Does direct seek agree with replay, reversal, interruption and resize? |
| A fraction, radical or fence | Hold a slot after its contents leave. Release it separately. Stretch a rule, preserve letter proportions and join the hook to a varying roof. Which heights or changed outlines require assembled pieces or a different explicit treatment? |
| An attached relation | Recompute the ends of an arrow from moving anchors at every sample. Try a commutative square or a network with a cycle, a new node and a removed edge. Do attachments survive midway and backward? |
| A graph changing with its parameter | Use the domain evaluator for the curve where a rigid transform would be false. Can we keep evaluation local and bounded while the label stays attached? |
| An object crossing views | Move $\Delta x$ and $\Delta y$ from a triangle into slope and then distance. Can we distinguish moving a label from leaving a second occurrence behind, handle $\Delta x=0$, and recover the exact source? |
| Depth | Try a CSS perspective view first. For a dense scene or a real 3D camera, project common anchors into a legible symbol layer. Test clipping, occlusion, picking and alignment as the camera moves. |

**When choosing whether KP should own more geometry**, compare against
CSS and a fair FLIP baseline with batched endpoint measurements and no
mid-transition reads. Try the same nonuniform table with a nested fraction.
Insert a column, preserve a vacated row before closing it, transpose and
check shared dimensions and baselines. Keep ordinary prose and outer
flow in CSS. Test reserving maximum extent versus resizing at boundaries.
Try a real code extraction of `price * quantity` into `subtotal` with
wrapping and indentation. Can either solution cross into a diagram without
losing the source or duplicating layout work?

Compare the author effort, exceptions, geometry bookkeeping, paint and
layout costs, and bytes for prepared playback versus interactive relayout.
Try playback with parsing and layout disabled. Inspect changed instances,
allocation and layer counts. If a second renderer is warranted, feed both
the same poses and compare anchors and baselines across fonts and scales.
Only consider packed updates or WASM after measuring the actual cost.
These were questions from the handoff. No universal renderer, rigid
transforms-only rule, new font, general TeX parser or production migration
has been selected.

### Reading a symbol in context

The author suspects that much mathematical discomfort is discomfort with
syntax. A reader should be able to stop at **any moment and any resolution**,
even before they know what to call a sign. A token can belong to more
than one object. Introducing unfamiliar syntax is a teaching opportunity.

Take $y_i=\sum_j a_{ij}x_j$. Point to the $j$ on $x_j$. It selects a
component, pairs it with a matrix column, and is bound by the sum. Open
the index, the pair, one term, the row calculation, the whole map or its
purpose in a model. Let a reader point between symbols to ask about implied
multiplication. Show where a convention first entered, how to pronounce
it, the local units and values, what can be renamed together and what
would break if only one occurrence changed. Expand a short sum first,
then compress it into the new notation and let the reader undo that
compression. Try translating into familiar notation and back.

**When a reader asks about a moving sign**, revisit [Identify and the two
other ways back][three-ways] and the [two-way notation table][other-orders].
Can the sign find its glossary entry and the entry find exactly these
occurrences? Can a note or card target the same instant? Return from two
levels of explanation to the suspended question, selection and playhead.
Test reading a new instance separately from executing the calculation.
Leave the primary reading quiet. An assisted lookup tells us little about
what the reader can recognize unaided.

### Objects that open into other objects

The author wants thorough, compositional standard objects, including
Fourier equations and Hessians. Annotate parts by role, switch
representations and arrange cases by context. A row or column can become
a block when the block is what the learner should see.

- **When changing matrix granularity**, start with the [semantic matrix
  product](2026-09-30-semantic-matrix-product.md). An entry already belongs
  to a row and a column. Can we fold entries into compatible blocks, change
  which partition is visible, then recover any entry and its contributions?
  A suggested 3D view arranges $T_{ikj}=A_{ik}B_{kj}$ as a box. Fixing
  $i,j$ shows the products for one dot product. Fixing $k$ shows one outer
  product. Summing over $k$ yields $AB$ either way. Does turning the box
  help someone see the connection?
- **When testing a representation that loses information**, compare
  $x^2+ay^4$ at the origin for positive, zero and negative $a$. Identical
  Hessians conceal a strict minimum, a non-strict minimum and a saddle.
  Can a surface, a section and the matrix show exactly what the second
  derivative test leaves open?
- **When opening a large formula term by term**, revisit the [Fourier
  example][fourier]. Follow one frequency from a rotating vector through
  signed scaling and accumulation. Distinguish the complex result from
  its magnitude. Make sign, frequency units and normalization explicit.
  Can the reader enter through geometry next time and rebuild the formula?

### Seeing why a pattern fits

The author wants to teach **how to spot a rule** as well as why it applies.
For derivatives or integrals, show the pattern, bind its roles to actual
subexpressions, and expose the first mismatch. Contrast an exact match,
a near miss, a repair and a case that needs another idea. Show what suggests
the move before giving it a name.

For example, in $\int \frac{2x+3}{x^2+2x+5}\,dx$ the denominator suggests
looking for its derivative. $2x+3=(2x+2)+1$. The logarithm accounts for
one contribution. The remaining $1/((x+1)^2+4)$ needs a different pattern.
Change just the 3 to 2. Which step disappears? Distinguish the derivation
of a rule, recognizing it, checking its hypotheses and using it.

**When writing the first rule comparison**, revisit the [earlier reference
decision][references]. The author's priority there was “gestalt and
composability.” Keep families and exceptions visible together at rest.
Can someone predict a useful substitution on an unfamiliar example after
the markings disappear? Try the sine/cosine cycle or the exceptional power
$-1$ if the table needs a different comparison.

### Tables, differences and practice

The author wants selective motion in reference tables, diffs and flashcards.
The surrounding rows can remain still while a cell explains itself.
Let a reader replay one change, compare two pinned cases, unroll a
derivation with its reasons, or collapse familiar steps. A useful diff
can ask about notation, semantic role, numerical value, cause, dependency
or an invariant. These can give different answers.

**When showing what changed**, raise $a_{23}$ by 2 with row 3 of $B$
equal to $[4,0,-1]$. Row 2 of $AB$ changes by $[8,0,-2]$. All three
calculations involve the changed entry. The middle answer stays fixed.
Can someone identify both the dependency and the zero contribution?
Start from the [bounded comparison work](../authoring/matrix-comparison-packet.md)
and its limits before choosing new machinery.

**When turning a distinction into cards**, save what the problem tests,
its intuition, relevant assumptions, examples, nearest counterexample,
tempting wrong answer and what would discriminate between explanations.
Try several prompts from the same evidence.

| Withhold | Ask |
| --- | --- |
| A symbol, cell, label or column | Reconstruct it, name the role, or point to its counterpart. |
| A connection, step or animation | Predict the motion, explain the relationship, or repair the missing inference. |
| A premise | Which condition licenses this conclusion? Can you break it while preserving everything else? |
| The example | Produce a case, a counterexample or a new application. Compare with your earlier answer and revise it. |

Try positive definite versus positive semidefinite, or whether least
squares residuals must sum to zero. Fitting an intercept guarantees the
latter in ordinary unweighted least squares. A fit through the origin
can still happen to have zero sum. Ask separately about a guarantee and
a coincidence. A cloze can hide the *reason* that separates them.

Preserve attempts, hints, the learner's own account and the exact source
revision as in the [practice decision](../decisions/2026-10-28-co-creative-practice-priority.md).
An observation and a tentative diagnosis have different status. Let the
learner disagree, postpone a proof, request a graded hint or reopen the
surrounding argument and return. Test delayed unaided transfer on a new
case. A scheduler and a global mastery score remain deferred.

### Teachers, books and generated tutorials

The author wants multiple books and tutorials to represent shared
structures with bidirectional links. **The teacher composes or creates
objects in networked sequences and curates what students actually need
to know.** An LLM should be able to discover a thorough object library
and dependency graph, tailor a tutorial to a student's competence and
link it to existing or newly created animations, transitions and references.

Three kinds of contribution emerged in discussion. A contributor might
supply a mathematical object and its conditions, a particularly lucid
explanation or contrast, or a whole course with its own narrative.
A thirty-second explanation of why swapping rows changes the sign of
a determinant should travel independently of the author's textbook.
This is one way to reconcile a thorough library with the [earlier emphasis
on tools and reuse](2026-09-23-medium-and-toolmaking-direction.md).
Measure what another teacher can do with a contribution and the work
required to check, maintain and reuse it.

**When a second book needs the same explanation**, revisit the [two
Jacobian reading orders][notebooks]. Those guides already share eight
sources. They do not establish arbitrary translation between conventions.
Try geometry, systems of equations and data analysis as different entrances
to linear algebra. Link an exact passage, object, role and moment in both
directions. Preserve the author's order and the learner's first encounter,
example, question and independent return point for each visit. Can the
other explanation accept this example with its units, assumptions and
notation? Distinguish mathematical relationships, computed consequences,
editorial links, personal notes and model suggestions. A later revision
must leave the old visit intelligible.

**When composing a course**, distinguish assumed knowledge, permitted
tools, assessed targets, supporting ideas, deferred justification and
optional enrichment. A teacher may allow a supplied derivative, expect
the student to interpret it and leave differentiating it untested.
Another may use that same physics question to teach the chain rule.
Dependencies depend on the explanatory route. Preserve deliberate omissions
and unresolved questions that will pay off several chapters later.

The author suggested physics with or without calculus and vectors.
Try changing one choice locally while preserving the rest of a course.

| Impulse | Without formal calculus | With calculus |
| --- | --- | --- |
| One axis | Signed areas of rectangles and triangles | Integrate the signed force over time |
| Vectors | Add impulse arrows for successive constant forces | Integrate each force component |

Return to the same collision months later. Subdivide the shaded region
and let the familiar sum acquire integral notation. Switching treatments
can itself teach the new syntax. Keep track of which forces can be handled
exactly, which cases now use approximations and which results the teacher
must supply. Can the teacher see every affected example, hidden assumption
and assessment before changing the setting? Also consider geometric arrows
versus components, motivation versus proof, hand work versus computation,
idealization, application, notation and assessment. Avoid assuming that
every combination is valid or that one difficulty level predicts all skills.

**When asking a model for a personalized tutorial**, give it a question,
teacher constraints and evidence about the learner. Let it find relevant
objects, dependencies, parameter ranges, methods, comparisons, examples,
pitfalls, prerequisites and available projections. Reuse a checked passage,
adapt it within its conditions or clearly propose new material. Use the
[generation entrypoint](../authoring/llm-generation-entrypoint.md) for
supported operations. Check references, prerequisites, mathematical truth
and provenance. Surface unsupported work as a typed repair gap. Keep draft
material distinct from reviewed contributions.

Try an algebra-and-trigonometry mechanics class that can read slopes.
Introduce vectors geometrically before components and prepare intuitions
for calculus. Then ask for a calculus version preserving the narrative
and demonstrations. Which restrictions can now be lifted? Where would
calculus needlessly distract? Audit the exercises and implicit syntax.
Can the student follow the main route, take a local detour and return to
an unassisted problem? Review a draft separately from admitting it into
the shared library.

### One familiar graph through a whole subject

The author's economics example asks for “all the categories of contrast”
and an automatically composed walkthrough of market structures on the
same simple supply and demand picture. Start with the [existing demand
shift](../threads/explanation-attention.md#delivered-economics-exemplar).
That lesson keeps supply fixed. The following variations are ideas.

**When designing a comparison table or revisiting economics**, try
three readings of one market.

1. **Hold the model fixed.** Contrast movement along a curve with a
   shift. Vary income, preferences, substitutes, complements, expectations,
   input prices, technology, productivity and entry. Compare elasticity
   and time horizons. Try binding and slack ceilings, floors and quotas,
   taxes, subsidies and tariffs, surplus and deadweight loss, externalities,
   information problems, public goods and adjustment lags. Ask where the
   original picture runs out of explanatory power.
2. **Hold the question fixed.** Compare market structures with compatible
   demand and cost assumptions. Keep axes and meaningful landmarks stable.
   In competition distinguish the price-taking firm from the market.
   For a single-price monopolist, introduce marginal revenue, choose an
   interior optimum where marginal revenue equals marginal cost and read
   price from demand. Explain why a demand-independent supply curve
   generally disappears. In oligopoly state the strategic rules. For
   monopolistic competition show differentiation, individual demand,
   entry and the conditions for zero long-run economic profit. Signal
   explicitly whenever the unit changes from market to firm.
3. **Hold the observation fixed.** Price rose. Did demand expand, supply
   contract, a tax change, a binding ceiling disappear or market power
   increase? What else would we need to see about quantity, receipts,
   costs or shortages? Can the reader distinguish an observation from
   a causal explanation? This could lead into econometrics.

One suggested contrast uses $P=14-Q$, constant marginal cost 2, identical
goods, no capacity limits and the standard simultaneous one-period games.
With market quantity first and price second, monopoly gives $(6,8)$,
Cournot duopoly $(8,6)$ and homogeneous Bertrand duopoly $(12,2)$,
the competitive result. Predict the effect of splitting the monopoly,
then change only what the two firms choose. The number of firms alone
cannot settle the prediction. Product differentiation needs another
assumption and belongs outside that numerical comparison.

Put market structures across the top. Down the side ask who sets price,
how output is chosen, what cost or demand shocks and entry do, whether
profits persist and who gains surplus. Play one row together, follow
one column, pin two cells, change elasticity, hide one result or open
the underlying derivation. Can the reader name the **fixed assumption**
and the **changed rule** in each comparison? An incompatible cell should
explain what additional model would be needed.

### Applied mathematics and other entrances

The author's original audience is college applied mathematics for engineers,
economists, people who need statistics and data scientists. Someone may
be fluent in computation and still be learning the notation or modeling
assumptions. Start from the question they face. Let them reach the
mathematics directly or through an application, as in the [mechanics
direction](../decisions/2026-09-11-applied-mathematics-mechanics-priority.md)
and [educational charter][charter].

The author also named high school, AP, introductory, intermediate and
advanced college study across physics, chemistry, biology, economics,
finance, ecology, epidemiology, engineering of all kinds, algorithms,
data structures, languages, frameworks and everyday tools such as pandas,
Git and the command line. A theoretical mathematics track is a later
possibility. These are potential audiences and subjects, with no rollout
order beyond the stated initial interest.

**When choosing a second discipline or level**, try one recurring picture.
Ask what varies, what survives, what the learner can predict, what looks
deceptively similar, what evidence separates cases and where the model
breaks. Some suggestions from the discussion follow.

| Starting point | What might transfer and what to check |
| --- | --- |
| A fitted line or distribution | Least squares through geometry, regression and computation. Shared measurement error can survive averaging. Track covariance, units, estimation assumptions and the numerical method separately. |
| A graph, grid or force diagram | Function transformations, calculus, a linear map's rank and determinant, then a spring from high school intuition through AP mechanics to coupled systems. What does a change of coordinates preserve? |
| A reaction energy diagram or a population trajectory | Compare rates and equilibrium, exponential decay, growth limits and interaction. Distinguish a state from a flow and a shared equation from its physical interpretation. |
| A cash-flow timeline | Vary timing, discounting and compounding. Which comparison requires another assumption about risk? |
| An array, tree or DataFrame | Track a heap in tree and array views through heapsort. Compare grouped means with a transform aligned to original rows. Can the learner predict the result's shape? |
| A commit graph or command | Follow simulated Git history, index and working tree through a change. Which names, files and states move? Let the language or tool model supply the consequences. |

The reusable part could be a mathematical relationship, a way of pointing,
a question or a contrast. Each discipline still owns what makes its claims
valid. Look for an explanation a second teacher can genuinely reuse before
expanding a catalogue.

## Where the second a comes from

**Approved by the author** · 23 December 2026 · One reversible extension
to the math layout lab, through human review. This was the first experiment
selected from the discussion. See [the outcome](#review-the-second-factor).
Execution belongs to `run-contract.kp.math-layout-distribution`.

Can someone follow one factor into both products and find its source
again without losing the surrounding fraction?

$$
y=\frac{a(b+c)}{d+1}+z
\quad\longrightarrow\quad
y=\frac{ab+ac}{d+1}+z
\qquad (d\ne -1).
$$

**Why this one.** The present sheet tests the freedom to move a mark.
Distribution adds the first case where a single visual object cannot
simply travel to one new location. The same relationship could later
answer a syntax question, power a comparison or supply a missing-step
prompt. Keeping the setting familiar lets us judge the explanation.
It postpones the harder typography and cross-view tests and cannot
settle which layout engine to adopt.

1. **Bind the two complete expressions.** Keep case 01 on the
   [existing development page](http://127.0.0.1:8217/experiments/math-layout/#slot)
   as the reference. Use real scalars and the fixed outer expression.
   Derive the numerator notation and correspondence from one structured
   fixture with roles checked by `verifyKpDistributionRewrite`. Preserve
   the denominator and outside context explicitly. The checker covers
   distribution of the numerator. Record the denominator condition and
   check the surrounding fixture separately. Derive the static KaTeX and
   MathJax endpoints from the same inputs for comparison.
2. **Restore, then distribute.** Retain **Original → Hold → Release**.
   Reopen the space and return the numerator to its original place before
   applying the rule. Distinguish temporary geometry from valid equations.
   Try carrying the existing $a$ mark toward $b$ while a second instance
   travels toward $c$. Both targets are distinct occurrences descending
   from the same factor. Preserve $b$ and $c$, account for the parentheses
   and the inner plus, and let the bar and neighbors settle to the target
   layout. Do not infer identity from equal letters, plus signs or positions.
3. **Make the path reversible.** Keep KP's retained SVG and existing
   playback clock. Prepare both layouts and the mapping before playback.
   Use the same sample for play, pause, seek and reverse. Make the settled
   expressions readable without motion and the controls usable by keyboard.
   Report unsupported or inconsistent bindings as a located gap. No
   inspector panel, second player or generic fallback.
4. **Check and compare.** Test missing or swapped bindings, distinct
   descendants, the retained context, both natural endpoints and backward
   lookup. Compare direct seeks with interrupted forward and reverse travel,
   including the instant where two marks become one. Check for missing or
   double-painted symbols, clipping, per-frame measurement or typesetting.
   Reuse `npm run test:math-layout`, `npm run typecheck:math-layout` and
   `npm run visual:math-layout`, plus the existing rewrite tests. Review
   display and inline at desktop and phone widths, with reduced motion.
   Separate measured behavior from human judgments about continuity.

**Stop for one human review.** Read the static pair, then scrub from the
restored numerator into $ab+ac$. Pause halfway, go backward and replay.
Can you point to the source of either $a$, explain why both are present
and keep track of $d+1$ and $+z$? Does motion help compared with the
pair alone? If the second factor appears from nowhere, or the resizing
draws more attention than the multiplication, revise this case before
generalizing. A clean check cannot answer those questions.

**Boundary.** Roll back only the case-01 extension, its bindings and
checks together. Preserve the original slot behavior, other specimens,
reference renderers, explicit delimiter gap, production reader, native
KaTeX compositor and existing semantic contracts. Approval covers this
experiment only.

**After reviewing the fraction**, revisit [reading a symbol in context](#reading-a-symbol-in-context).
Could either $a$ open the same explanation and return to the precise
instant? If the next decision concerns portability, use the
[triangle and attached labels](#meaning-and-movement) as the contrasting
case before proposing a shared mechanism. Both require separate selection.

## A first unattended run

**Earlier proposal · 23 December 2026.** The author asked for a deeper
queue after noting how quickly the lab experiments finished. Use the
[expanded proposal](../2026-12-23-math-layout-overnight.md) for the current
choice of scope. The original reasoning below is retained for comparison.

The author wants substantial development
with little supervision. Keep the [accepted motion](#review-the-second-factor)
available throughout. Return with two things to try and one question a
teacher can reuse. All three start from the accepted case independently.

### Which x came from the sum?

$$
\frac{x}{q}(x+c)\longrightarrow\frac{x}{q}\,x+\frac{x}{q}\,c
\qquad(q\ne0).
$$

All three occurrences of $x$ denote the same variable. The two numerators
descend from the fraction. The $x$ beside the first fraction came from inside the sum.
Can someone pick it out on the way back?

1. **Move a whole factor (`whole-factor`).** Start here because the lab's
   [current split](../../../src/experiments/math-layout/slot-motion.ts) moves
   one glyph. KP already has a [checked two-thirds example](../../../src/semantic/fraction-fan-out-fixture.ts)
   and [experience moving fractions together](../../../src/rendering/fraction-distribution-coherent-motion.ts).
   Use those as controls. For real scalars, the [distribution checker](../../../src/semantic/structured-expression-rewrite.ts)
   checks ordered subtrees. Supply the nonzero condition separately and
   explicitly bind the children inside each quotient. Check all three
   histories, reject a swapped $x$ or changed denominator, and keep each
   bar with its numerator and denominator through reverse and seek.
   Compare the natural endpoints in KP, KaTeX and MathJax. Judge whether
   the fraction reads as a unit.
2. **Ask about either a (`ask-here`).** On the original case, pause as
   the copy crosses the plus. Select it by pointer or keyboard. Read
   what it multiplies, then why both products need it. Return to the
   same occurrence, frame and focus. Try the other $a$. Both share a
   reason and have different destinations. Reuse the [prior inspection work](2026-09-29-symbolic-inspection-exemplar.md)
   where applicable. Test selection when marks overlap, hidden copies,
   Escape, resizing and stale references. Judge whether the explanation
   helps without interrupting the reader's train of thought.
3. **Reuse the distinction (`missing-factor`).** Give a teacher a checked
   example of a reference entry and a practice prompt derived from case 01.
   Ask whether $a(b+c)=ab+c$ always holds. It passes at $a=1$ but fails at
   $(a,b,c)=(2,3,4)$, giving 10 instead of 14. Check that both readings
   point to the same revision and step, the answer stays hidden until
   requested, and a stale link fails explicitly. Deliver a testable
   content example for review. Defer card UI, storage and scheduling.

### What can proceed while the author is away

Use the [development sheet](http://127.0.0.1:8217/experiments/math-layout/)
and its retained SVG, one playback clock and structured fixtures. Keep
each visible experiment opt-in and independently removable. Default case
01, the native compositor, reader and public authoring contracts stay
intact. Record any hand-authored mappings and the work a second author
would still need. In particular, could that author change the letters
without setting coordinates or retiming the split? Never fill a gap by
guessing from the letters.

**Before departure (`preflight`).** Confirm scope, browser access, server,
fixtures, worktree and backup. At planning time `theseus plan run` found
no active run, five items for triage and two older actions missing sources
([authoring](2026-09-22-authoring-repeatability-closeout.md) and
[polynomial extraction](2026-10-06-polynomial-matrix.md)). The generic
`theseus plan checks quick` and `standard` profiles failed. They also
flagged 15 missing file targets and size and import issues. After approval,
verify the original records, repair substantiated source links through
the CLI and recheck readiness. Preserve pauses and review decisions.
Surface any remaining mandatory blockers before relying on an unattended
session. No global cleanup or rule changes are proposed.

Propose **up to eight hours, including a final 90 minutes for verification
and handoff**. Completion time is uncertain. After approval, take the
three items in order where possible. Save each visual candidate for
review. Keep its dependent work on hold and continue independent work.
The only optional fallback (`root-report`) is a bounded
report on [case 02's indexed radical](http://127.0.0.1:8217/experiments/math-layout/?guides=1#radical)
if required work stalls. Compare roof, index and baseline across both
styles against the existing references. Leave the rendering unchanged.
Stop early when the required candidates are ready or eligible work runs out.

Limit repairs to demonstrated blockers within these examples. No
publication, paid calls, new services or background jobs. Pair each
change with its checks in a separate reversible commit. Run
`npm run test:math-layout` and `npm run typecheck:math-layout` plus the
affected semantic tests. For both visual candidates use `npm run visual:math-layout`
on desktop and phone, including reduced motion. Recheck the original and
any parked work after shared edits. Validate the combined changes, record
evidence in Theseus and verify the branch backup. Return one review with
links, questions and unfinished work. Only promote or extend a treatment
after its own review and separate approval.

[teaching-roadmap]: https://github.com/kyleeschen1/kp/blob/64a98469f2c6945c1c4d447684d04fc5daf1ce51/docs/project/roadmap.md#recommended-next
[charter]: https://github.com/kyleeschen1/kp/blob/64a98469f2c6945c1c4d447684d04fc5daf1ce51/docs/project/strategy.md#how-we-teach
[references]: https://github.com/kyleeschen1/kp/blob/64a98469f2c6945c1c4d447684d04fc5daf1ce51/docs/project/decisions/2026-11-26-compact-question-led-vignettes.md
[three-ways]: https://github.com/kyleeschen1/kp/blob/64a98469f2c6945c1c4d447684d04fc5daf1ce51/docs/project/reviews/2026-12-19-guiding-attention.md#three-ways-back
[other-orders]: https://github.com/kyleeschen1/kp/blob/64a98469f2c6945c1c4d447684d04fc5daf1ce51/docs/project/reviews/2026-12-19-guiding-attention.md#return-cues-for-other-organizations
[fourier]: https://github.com/kyleeschen1/kp/blob/64a98469f2c6945c1c4d447684d04fc5daf1ce51/docs/project/reviews/2026-12-19-guiding-attention.md#what-to-revisit
[notebooks]: https://github.com/kyleeschen1/kp/blob/64a98469f2c6945c1c4d447684d04fc5daf1ce51/docs/project/reviews/2026-12-18-connected-notebooks.md#follow-the-idea-elsewhere
