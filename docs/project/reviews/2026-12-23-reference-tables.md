# Reference tables worth building

[Overnight proposal](../2026-12-23-math-layout-overnight.md) · [Linked views](2026-12-23-linked-view-specimens.md) · [Conversation notes](2026-12-23-math-layout-lab.md#from-math-layout-to-connected-explanations)

**Design specimens, December 23.** Read the tables on paper first.
A useful row lets someone make a prediction, see a distinction and find
the condition that matters. A useful column lets them compare several
cases without losing their place. The proposed motions, links and exercises
are invitations to build. These pages make no claim of implemented coverage.

| Start with a question | Open a table | Try this selection |
| --- | --- | --- |
| What should I try first? | [Derivatives](#derivatives) · [Substitution](#recognizing-a-substitution) | Align a candidate with a rule, then reveal the first mismatch. |
| How do I read this? | [Syntax](#one-index-at-seven-resolutions) · [Implied operations](#where-nothing-is-printed) | Point to a subscript, then to a gap between two symbols. |
| Can the view change while the answer stays fixed? | [Diffs](#what-changed) · [Matrix products](#one-product-many-readings) | Pin two representations and follow one term. |
| What does this test leave out? | [Hessians](#when-the-hessian-cannot-decide) · [Fourier coefficients](#which-frequency) | Hold one display fixed while the other reveals a difference. |
| Where have I seen this before? | [Quadratic forms](#one-form-across-books) · [Least squares](#four-ways-into-least-squares) · [Averaging](#what-survives-averaging) | Carry one example across books with its units and assumptions. |
| What can I learn from one graph? | [Supply and demand](#one-market-many-contrasts) · [Market structures](#change-the-game) · [Reverse questions](#price-went-up) | Play a row across models, then follow a column down. |
| Can two teachers use the same demonstration? | [Impulse](#the-same-collision-four-ways) · [Course settings](#a-teacher-changes-one-assumption) · [Levels](#one-spring-over-several-years) | Change calculus and vectors independently. |
| What else could use this form? | [Applied mathematics](#read-by-profession-or-by-mathematics) · [Recurring models](#where-an-analogy-stops) · [Subjects](#a-familiar-picture-for-each-subject) · [Computing](#trace-a-computation) | Enter through an application. Find a case where the analogy breaks. |
| Can this become practice? | [Questions](#one-distinction-several-questions) · [Object records](#what-a-library-entry-needs) · [Tutorials](#two-books-and-a-tutor) | Hide a reason, predict, ask for help and return to the source. |

## How a table should behave

A page at rest should be a complete reference. The reader initiates
movement. Keep row headers, units, hypotheses, exceptions and the
surrounding rows readable. Preserve the scroll anchor and reserve the
source cell during temporary extraction.

| Selection | Proposed action | Return or refusal |
| --- | --- | --- |
| Glyph, gap or term | Identify it, pronounce it, reveal the local role, visit its source. | Return to the exact occurrence. Offer alternate meanings for an unresolved convention. |
| Cell | Play just its transformation, then substitute a concrete example. | Collapse back to the rule. Other rows keep their geometry. |
| Row | Animate one relationship, or apply the same named intervention across columns. | Leave incompatible cells visible with the missing assumption. |
| Column | Walk through one model or object in a deliberate order. | Restore the selected row and focus when leaving the walk. |
| Two cells | Pin one. Align corresponding roles and show what changed and what stayed fixed. | State the evidence for the relation. Allow an honest “no known link”. |
| Several rows or a rectangle | Extract a temporary comparison. For periodic derivatives fold the rows into a cycle. | Preserve a place for each source and restore the original order. |
| A premise, edge or result | Hide it and ask the reader to reconstruct, distinguish, predict or explain. | Withhold the answer across linked displays, labels and accessible alternatives until reveal. |
| A model change | Replay only its consequences. Show the old value as history if useful. | Restore settings, selections and pinned comparisons independently. |

An author supplies the actual object revision, row and column meanings,
role bindings, claim, conditions, one example, one confusable case, what
the learner should notice, and the question to test later. Record the
source of each assertion and how to open the relevant moment. A missing
binding leaves the static reading intact. Let a small screen show a named
column and pinned comparator with stable row headings.

## Derivatives

Read real-valued functions on domains where the indicated derivatives
exist. Trigonometric arguments use radians.

| Function | Derivative | What to follow | A useful trap |
| --- | --- | --- | --- |
| $x^n$, $n$ constant, $x>0$ | $nx^{n-1}$ | One exponent contributes to two places. | $x^x$ has a variable exponent. |
| $e^x$ | $e^x$ | The same functional form survives. | $e^{3x}$ acquires a factor of 3. |
| $\ln x$, $x>0$ | $1/x$ | The input becomes the denominator. | $\ln(x^2)$ needs the chain rule on $x\ne0$. |
| $\sin x$ | $\cos x$ | Align this output with the next input. | What happens to the sign one step later? |
| $\cos x$ | $-\sin x$ | The minus sign enters here. | Differentiate twice, then four times. |
| $u(x)v(x)$ | $u'v+uv'$ | Only one factor changes per term. | $u'v'$ loses both original partners. |
| $f(g(x))$ | $f'(g(x))g'(x)$ | Keep the inner argument intact inside the outer derivative. | $\sin(x^2)$ and $(\sin x)^2$ have different outer functions. |

Pin the chain rule and unfold it into $\sin(x^2)\mapsto2x\cos(x^2)$.
Align outer function, inner expression and derivative with the general
rule. Close the example and recover the row. Separately arrange
$\sin x,\cos x,-\sin x,-\cos x$ in a four-step cycle. Ask for the 17th
derivative of sine before highlighting the next step.

**Reverse the question.** The power antiderivative
$x^{n+1}/(n+1)+C$ on $x>0$ excludes $n=-1$. Keep that exceptional row
beside it with $\ln x+C$. Ask why the ordinary formula fails.

## Recognizing a substitution

Before showing the name of a rule, invite the reader to choose an inner
expression and predict its derivative. Align the pattern and the example.

| Reading | Candidate $u$ | Expected $du$ | Remaining operation | Check |
| --- | --- | --- | --- | --- |
| $\int f'(x)g(f(x))\,dx$ | $f(x)$ | $f'(x)\,dx$ | Integrate $g(u)$ | Require the relevant differentiability and an antiderivative on the interval. |
| $\int 2x\cos(x^2+1)\,dx$ | $x^2+1$ | $2x\,dx$ | Integrate $\cos u$ | Differentiate $\sin(x^2+1)$. |
| $\int(3x^2+2)/(x^3+2x+7)\,dx$ | $x^3+2x+7$ | $(3x^2+2)\,dx$ | Integrate $1/u$ | $\ln\lvert u\rvert$ on an interval avoiding zero |

Now pin $q=x^2+2x+5=(x+1)^2+4$ with $q'=2x+2$. Compare the available
numerator $N$ with $q'$ in $\int N/q\,dx$. Write $L=\ln q$ and
$R=\tfrac12\arctan((x+1)/2)$. Then $L'=q'/q$ and $R'=1/q$.
Each answer admits an arbitrary additive constant.

| $N$ | Useful decomposition | What changes | Antiderivative |
| --- | --- | --- | --- |
| $2x+2$ | $q'$ | Exact match | $L$ |
| $x+1$ | $q'/2$ | Rescale | $L/2$ |
| $2x+3$ | $q'+1$ | Split off a remainder | $L+R$ |
| $x$ | $q'/2-1$ | Rescale and split | $L/2-R$ |
| $1$ | $0q'+1$ | Complete the square | $R$ |

**The first playable table.** Keep all five rows and the rule in view.
Select $2x+3$. Align the first $2x+2$ with $q'$ and keep the extra
unit visible. Show the two integrals. Pin the first row, change 3 to 2,
and let the reader predict which part disappears. Hide the answer column
and try $4x+1$ unaided. The author key is $2L-3R+C$. A useful recognition
cue may suggest a method even when the complete check rejects a direct match.

## One index at seven resolutions

Keep $y_i=\sum_{j=1}^{n}a_{ij}x_j$ in place. Let the reader choose
the $j$ in $a_{ij}$ or in $x_j$ and reach all seven readings.

| Resolution | What the reader can discover | What to tie together |
| --- | --- | --- |
| Identify | Say “jay”. Here it is an index. | The selected occurrence |
| Read the syntax | Second subscript of $a$, or the component subscript of $x$ | $i$ is a row and $j$ a column in $a_{ij}$. |
| Find the binding | $j$ runs from 1 to $n$ while $i$ is fixed. | All three $j$ occurrences including the binder. Try a consistent fresh rename. |
| Execute | Pick a matching pair, multiply, then sum over $j$. | The pair, its product and the extent of the summation |
| Substitute | Set $i=2,n=3$. | $a_{21}x_1+a_{22}x_2+a_{23}x_3$ |
| Interpret | The result is one row's dot product with the vector. | Row 2, the vector and one scalar output |
| Step back | This is one component of $\mathbf y=A\mathbf x$. | All output rows and the role of this map in a model |

These memberships overlap. Offer a route through syntax, another through
the binding and another through contributing values. Test the difference
between changing every bound $j$ to a fresh $k$ and changing only one.

## Where nothing is printed

| Notation | Reveal on request | Distinguish |
| --- | --- | --- |
| $2x$ | $2\cdot x$ | Juxtaposition and a multi-digit numeral |
| $f(x+h)-f(x)$ | Two evaluations followed by subtraction | A single argument and multiplication by a parenthesized sum |
| $A\mathbf x$, $AB$ | Declared object types, dimensions, operation and order | Scalar, matrix and elementwise products |
| $a_{ij}$ | Indexed access | Two indices and a product of two letters |
| $\sin^2 x$ | $(\sin x)^2$ | $\sin(x^2)$ |
| $f^{-1}(x)$ | The inverse under a stated domain convention | $1/f(x)$ and an inverse image of a set |
| $\int f(x)\,dx$ | Scope of the integrand and variable of integration | A parameter held constant |
| $P(A\mid B)$ | Restrict attention to $B$ when $P(B)>0$. | $P(B\mid A)$ and $P(A\cap B)$ |
| $\{x\in\mathbb R:x>0\}$ | Read the colon as “such that”. | A ratio, division or a type declaration |

Try pointing into the gap, expanding the operation and closing it again.
Preserve unresolved meanings on import. Record where the convention was
introduced, how to say it and which uses depend on it.

## What changed

| Before and after | What moves | What stays true | What to ask |
| --- | --- | --- | --- |
| $(x+1)^2$ and $x^2+2x+1$ | Notation, grouping and provenance | Identical function and graph | Can the graph tell which expression was written? |
| $x^2$ and $(x-3)^2+2$ | Input shift, output shift and vertex $(0,0)\to(3,2)$ | Shape and opening | Why does the minus sign move the vertex right? |
| $a(b+c)$ and $ab+ac$ | One factor supplies two products. | Value for every real input | What fails in $ab+c$? |
| $a_{23}$ and $a_{23}+2$ | Three affected computations in a product | All other rows and possibly a value in the affected row | Which zero came from a zero multiplier? |
| A rate of 2% and one of 3% | The base changes from 1.02 to 1.03. | Initial amount and horizon when pinned | Distinguish one percentage point from 50% relative growth in the rate. |

Offer different questions about the same pair. What changed in the
symbols, structure, meaning, operation, picture, numbers or dependency?
What survived? A causal interpretation needs a model of the intervention.

## One product, many readings

For $A$ of shape $m\times n$ and $B$ of shape $n\times p$, open
$C=AB$ one way and close it another. Use the [worked matrix and zero
contribution](2026-12-23-linked-view-specimens.md#the-product-that-answers-four-questions).

| Reading | Equivalent expression | Unit to follow |
| --- | --- | --- |
| Entry | $c_{ij}=\sum_k a_{ik}b_{kj}$ | One contribution $(i,k,j)$ |
| Row and column | $c_{ij}=A_{i,:}B_{:,j}$ | The same pair inside the dot product |
| Column images | $C_{:,j}=A B_{:,j}$ | One output column |
| Row images | $C_{i,:}=A_{i,:} B$ | One output row |
| Outer products | $C=\sum_k A_{:,k}B_{k,:}$ | One layer indexed by $k$ |
| Blocks | $C=A_1B_1+A_2B_2$ for $A=[A_1\ A_2]$, $B$ stacked from $B_1,B_2$ | The same partition along the shared dimension |

Expand one symbolic strip into entries while its neighbors remain blocks.
Switch row and column groupings. Show sizes without values. An incompatible
partition must fail before drawing. In a separate trace swap two rows of
a square matrix and follow the change of sign of the determinant.
A change of grouping alone has no such effect.

## When the Hessian cannot decide

Take $f_a(x,y)=x^2+ay^4$. Every row has gradient zero and Hessian
$\operatorname{diag}(2,0)$ at the origin. Keep that matrix fixed and vary
the surface, contour and vertical slice $x=0$ together.

| $a$ | Slice $f_a(0,y)$ | Origin | What a prediction should use |
| ---: | --- | --- | --- |
| 1 | $y^4$ | Strict minimum | Both terms are nonnegative and vanish together only at the origin. |
| 0 | $0$ | Non-strict minimum | The whole $y$-axis has the same value. |
| $-1$ | $-y^4$ | Saddle | The two axes give opposite signs away from zero. |

Let the reader select the zero eigenvalue and ask which direction needs
a closer look. Keep the distinction between positive definite and positive
semidefinite available as a separate question.

## Which frequency

Use the four-point discrete convention $X_k=\sum_{n=0}^3x_n e^{-2\pi i kn/4}$.
Hold the scale and sign convention visible. Track $k=1$ as a rotating
unit vector, its signed weighted copies, their accumulated sum, the
complex coefficient and its magnitude.

| Input | $X_0$ | $X_1$ | $X_2$ | $X_3$ | Ask |
| --- | ---: | ---: | ---: | ---: | --- |
| $[1,0,-1,0]$ | 0 | 2 | 0 | 2 | Which two contributions point the same way? |
| $[0,1,0,-1]$ | 0 | $-2i$ | 0 | $2i$ | Which view hides the circular shift? |
| $[1,1,1,1]$ | 4 | 0 | 0 | 0 | How can every sample contribute and a coefficient vanish? |

Pin the first two magnitude spectra. Their agreement hides different
phases. Open one coefficient and recover its four contributions. Separate
sample number, frequency bin, physical frequency and transform convention.

## One form across books

Align the slots of $v^\mathsf{T}Mv$. Keep a visible distinction between
a shared definition, a new instance, an algebraic derivation and a useful
analogy. Recover each book's original notation when closing the comparison.

| Encounter | Vector slot | Matrix slot | What must travel with the link |
| --- | --- | --- | --- |
| Linear algebra | $x$ | $A$ | Dimensions and field. Symmetry is an extra condition. |
| Calculus | Displacement $h$ | $H_f/2$ at the base point | Second-order Taylor term and differentiability assumptions |
| Statistics | $x-\mu$ | $\Sigma^{-1}$ | Squared Mahalanobis distance, requiring invertible covariance here |
| Least squares | Residual $X\beta-y$ | Identity | The residual depends on $\beta$. The full loss can contain linear and constant terms in $\beta$. |
| Portfolio example | Weights $w$ | Covariance $\Sigma$ | Variance under consistent definitions of returns and horizon |
| Mechanics | Velocity $v$ | Mass matrix $M/2$ | Kinetic energy in the stated coordinates |

**A link that explains a coefficient.** From the two off-diagonal
entries of a symmetric covariance matrix, go to
$w_1^2\sigma_1^2+2w_1w_2\sigma_{12}+w_2^2\sigma_2^2$.
Unfold the middle term into both source contributions. Trace the 2 back
to symmetry, then return to the precise entry the reader started with.

## Four ways into least squares

| Entrance | What the reader needs here | What to show | What can wait |
| --- | --- | --- | --- |
| Arithmetic | Deviations and squares | A constant fit to two numbers, then their mean | Projection, probability |
| Calculus | Partial derivatives | Minimize $\lVert y-X\beta\rVert^2$ and derive the normal equations. | Sampling interpretation |
| Geometry | Spans and inner products | The fitted vector is a projection. Residuals are orthogonal to every design column. | Differentiation |
| Statistics | A specified model and what its assumptions buy | Separate fitting from interpretation and uncertainty. | A complete numerical derivation |

For $X$ of shape $n\times p$, inspect $X^\mathsf TX$ as a symmetric
$p\times p$ Gram matrix. Full column rank makes it invertible. Duplicate a
column. The fitted vector remains unique in ordinary least squares even
when coefficients need not be. Distinguish the inverse formula from a
recommended numerical algorithm.

| Does the residual sum vanish? | $y$ | Design | Residuals | What it tests |
| --- | --- | --- | --- | --- |
| Guaranteed here | $[1,3]$ | Intercept only | $[-1,1]$ | The constant vector belongs to the column space. |
| Fails here | $[1,3]$ | One column $[1,0]$ | $[0,3]$ | Orthogonality to the given column is insufficient. |
| Happens anyway | $[2,0,4]$ | One column $[1,2,3]$ | $[1,-2,1]$ | The sum is zero for these data. The design alone does not guarantee it. |

## What survives averaging

Take $X_i=\theta+B+\varepsilon_i$ with fixed $\theta$, a common random
error of variance $\tau^2$ independent of the mutually independent errors
of variance $\sigma^2$. All errors have mean zero. For the equally weighted
average the variance is $\tau^2+\sigma^2/n$. Use $\tau^2=1$ and $\sigma^2=9$.

| $n$ | Independent part | Shared part | Total variance |
| ---: | ---: | ---: | ---: |
| 1 | 9 | 1 | 10 |
| 10 | 0.9 | 1 | 1.9 |
| 100 | 0.09 | 1 | 1.09 |
| 10,000 | 0.0009 | 1 | 1.0009 |

Show one common shift across all measurements and the many individual
errors alongside this table. Pin the limiting value. Switch the labels
from sensors to repeated experiments, equally exposed assets or prediction
errors only after identifying what the shared component means there.
A different covariance structure requires returning to $w^\mathsf T\Sigma w$.

## Read by profession or by mathematics

| Structure | Engineer | Economist | Statistician | Data scientist |
| --- | --- | --- | --- | --- |
| Eigenvectors | Vibration modes | Local dynamics | Covariance axes | PCA |
| Quadratic forms | Energy | Portfolio variance | Distances | Squared loss |
| Jacobian | Robot motion | Comparative statics | Variable transformation | Backpropagation |
| Hessian | Potential curvature | Concavity | Likelihood curvature | Optimization |
| Projection | Approximation | Regression | Least squares | Dimensionality reduction |
| Fourier analysis | Signal components | Cycles | Spectral density | Frequency features |
| Differential equations | Control | Growth | Dynamic models | Continuous-time systems |
| Conditional probability | Reliability | Decisions | Inference | Classification |

A column becomes a professional refresher. A row becomes a lesson in
transfer. Mark each link as a shared operation, a specialization with
additional assumptions, a derivation or an analogy before offering it.

## One market, many contrasts

Begin with the [existing demand shift](../threads/explanation-attention.md#delivered-economics-exemplar).
It holds supply fixed. Every new row needs its own named intervention.
Keep price on the vertical axis, market quantity on the horizontal axis
and a visible label when the unit becomes a firm.

| Contrast | Change | Hold or observe | Ask before revealing |
| --- | --- | --- | --- |
| Along a curve | Posted price | Demand schedule | Did willingness to buy at any given price change? |
| Demand shift | Income, preferences, expectations or another good's price | Supply and the other demand determinants | Normal or inferior? Substitute or complement? |
| Supply shift | Input cost, technology, productivity or sellers | Demand | Which quantity can be offered at the old price? |
| Sensitivity | Slope, comparison point or horizon | A named point and consistent units | Is a steeper drawing sufficient evidence about elasticity? |
| Constraint | Ceiling, floor or quota | Original clearing point | Is it binding? How is scarce output assigned? |
| Wedge | Per-unit tax or subsidy | Buyer price, seller receipts and quantity as distinct readings | Who remits it and who bears it? |
| Trade | Tariff | World price and trade assumptions | What trade model must be added first? |
| Welfare | A policy under stated valuation and cost assumptions | Surplus, transfers and lost trades separately | Which region is a transfer? |
| Market power | Number of firms, strategic choice or product differentiation | Comparable demand and technology where possible | Is the market graph enough to represent the firm? |
| Market failure | External cost, information or public good | Explicitly distinguish private and social quantities | What observation or curve is missing? |
| Dynamics | Delay, entry, adjustment or expectations | Time horizon and adjustment rule | Does a static crossing tell us the path? |

## Change the game

Use a hypothetical one-period market with $P=A-Q$, $A=14$, constant
marginal cost $m=2$, zero fixed cost, identical goods and no capacity
limits. The two-firm games have simultaneous choices. Use the symmetric
quantity equilibrium and homogeneous price competition with equal sharing
on ties. The benchmark is competitive price-taking. Hold units and axes
fixed, and show a firm's problem in a separate view.

| Question | Competition | Monopoly | Cournot pair | Bertrand pair | Differentiated firms |
| --- | --- | --- | --- | --- | --- |
| Who chooses? | Firms take price. | One seller sets quantity or the corresponding price. | Each chooses quantity. | Each chooses price. | Each faces its own residual demand. |
| What sets output? | $P=m$ | $A-2Q=m$ at the interior optimum | Each best responds to the other's quantity. | Under these assumptions bids compete down to $m$. | Specify preferences, variety, costs and entry. |
| Baseline $(Q,P)$ | $(12,2)$ | $(6,8)$ | $(8,6)$ | $(12,2)$ | Underdetermined |
| Raise only $m$ to 5 | $(9,5)$ | $(4.5,9.5)$ | $(6,8)$ | $(9,5)$ | Need firm demand and cost response. |
| Raise only $A$ to 17 | $(15,2)$ | $(7.5,9.5)$ | $(10,7)$ | $(15,2)$ | Need demand for each product. |
| Baseline consumer surplus | 72 | 18 | 32 | 72 | Specify valuations. |
| Baseline combined profit | 0 | 36 | 32 | 0 | Long-run free entry is a separate condition. |
| Baseline deadweight loss | 0 | 18 | 8 | 0 | Specify a welfare benchmark. |
| Another seller enters | Industry still clears at cost under the benchmark. | Choose a strategic game first. | Three quantity setters give $(9,5)$ at baseline parameters. | Same homogeneous equilibrium outcome. | Entry can change each firm's demand. |

**Walkthrough.** Start competitive. Move to one seller. Keep demand,
introduce marginal revenue, choose quantity at marginal cost and trace
back to demand for price. Retire the independent competitive supply curve.
Split the seller in two. First have them choose quantities, then prices.
Pin those last two cases. Ask what actually changed. Only then add
differentiation and switch to the firm's demand, average cost and entry
conditions. In the standard monopolistic competition picture, free entry
can eliminate economic profit while price exceeds marginal cost. It
needs additional assumptions. Leave the missing numerical cells unfilled.

For the specified homogeneous cases, market quantities are respectively
$1,\tfrac12,\tfrac23,1$ times $A-m$ when $A>m$. Derive price from demand.
Consumer surplus is $Q^2/2$ and combined profit is $(P-m)Q$. Lost surplus
is $(A-m-Q)^2/2$. Each shock row resets to the baseline. The matching
competitive and price-game outcomes do not identify the mechanism.

## Price went up

Start this separate exercise with upward-sloping competitive supply and
downward-sloping demand. Reveal one observation at a time. A single price
record can support several accounts.

| Candidate account | Additional observation to seek | What makes the comparison meaningful |
| --- | --- | --- |
| Demand expanded | Quantity rose. | Stable supply, one shift and market clearing |
| Supply contracted | Quantity fell. | Stable demand and the same qualifications |
| Tax wedge widened | Buyer price and seller receipts separated. | Observe both prices and tax timing. |
| Binding ceiling removed | Prior shortage or rationing disappeared. | Observe availability as well as posted price. |
| Strategic behavior changed | Costs, margins and output choices changed. | Need a model of conduct and comparable products. |

Ask for evidence that would discriminate between two accounts. Keep
multiple candidates visible when the data do not identify one.

## The same collision four ways

Hold mass and the initial state fixed. Let the **net** force be $(2,0)$ N
for one second and $(0,3)$ N for two seconds. The horizontal component
of impulse is 2 N·s. The total vector is $(2,6)$ N·s. The scalar reading
below is an explicit horizontal projection of the same event.

| View | Without formal calculus | With calculus |
| --- | --- | --- |
| Horizontal component | Two rectangles with signed areas 2 and 0 | $\Delta p_x=\int F_x\,dt=2$ in the stated units |
| Vector | Add arrows $(2,0)$ and $(0,6)$ | $\Delta\mathbf p=\int\mathbf F\,dt=(2,6)$ in the stated units |

Synchronize a force plot, a momentum arrow and an accumulated sum.
Review once with no integral notation. Later subdivide the same area,
show the sum and introduce the integral. A continuously varying force
may require an approximation or a supplied result in the first version.
A single component cannot recover the full vector.

## A teacher changes one assumption

| Choice | Plausible settings | What to audit before changing it |
| --- | --- | --- |
| Calculus | Algebra, intuition about rates, full calculus | Exact cases, approximations and results supplied on trust |
| Vectors | Signed scalar, geometric arrows, components, vector algebra | Lost directions, basis choices and dimensions |
| Justification | Use, motivate, derive, prove | Claims deliberately left open and where to return |
| Computation | Hand, calculator, Python, simulation | Numerical error and what a student must calculate independently |
| Model | Idealized, progressively realistic, empirical | New parameters, evidence and domain limits |
| Application | General, mechanical, electrical, biological | Which quantities and units really correspond |
| Convention | Book, teacher, familiar alternative | Bindings, sign conventions and first introduction of each symbol |
| Assessment | Recognize, calculate, explain, model, transfer | Which hints would reveal the answer |

Apply a setting at course, chapter, lesson or example level. Show local
exceptions. Mark each dependency as assumed, permitted, assessed,
supporting, deferred or enrichment. A supplied derivative can be permitted
while interpreting its sign is assessed. Changing the target to
differentiation must change the question and its hint policy.

## One spring over several years

| Reader | Keep visible | New question or representation |
| --- | --- | --- |
| High school | A mass, equilibrium mark and repeatable motion | Which change makes one cycle take longer? |
| AP mechanics | Signed displacement and restoring force | Relate $F=-kx$ to acceleration, velocity and energy. |
| Introductory calculus | Same phase marker | Tie $x$, $v$ and acceleration graphs to one instant. |
| Differential equations | Same unforced, undamped idealization | Solve $m\ddot x+kx=0$ and recover $\omega=\sqrt{k/m}$. |
| Intermediate engineering | A labeled change of model | Add damping and forcing. Compare transient and driven responses. |
| Advanced engineering | Individual masses and couplings | $M\ddot x+C\dot x+Kx=F(t)$. Which modes belong to the undamped model? |
| Later theory | Precisely stated assumptions | Ask about existence, uniqueness, stability and linear operators. |

## Where an analogy stops

| Shared pattern | Possible rows in a reference | The boundary to expose |
| --- | --- | --- |
| $X_0 e^{-kt}$ | Decay, ideal capacitor discharge, continuous depreciation, discount factor, exponential weights | Align rate, time and units. A discount factor and a physical state play different roles. |
| First-order change | Chemical concentration under an assumed rate law, constant-hazard survival, population decline | Identify the state and the assumptions behind a constant proportional rate. |
| Oscillation and feedback | Mechanical spring, circuit, controller, physiological regulation | Separate a linearized approximation from the underlying system. |
| Conservation and flow | Fluid balance, charge, traffic, stock and flow accounts | Name the boundary, sources, sinks and units. |
| Logistic curve | Saturating growth, classification link | A probability link need not describe a trajectory in time. |
| Network | Transport, circuits, contact diagrams, code dependencies | An edge might mean flow, a possible interaction or a prerequisite. |
| Random walk and Markov chain | Diffusion, state models, algorithm traces | Identify the state and check what history the transition needs. |
| Equilibrium | Mechanics, chemistry, markets, games | Force balance, rate balance, clearing and best responses have distinct tests. |
| Convolution | Sum of independent variables, filters, imaging | Check independence, linearity or boundary conventions as appropriate. |
| Gradient | Optimization, potentials, marginal effects | Name the coordinates, sign and what is held fixed. |

## A familiar picture for each subject

These are possible indexes for future reference tables. The first
audience remains college applied mathematics. A row suggests one picture,
one family of interventions and one distinction worth testing. Specialist
examples need their own domain review.

| Entrance | Keep the picture | Vary | A contrast to teach |
| --- | --- | --- | --- |
| Arithmetic, algebra and functions | Number line or function graph | Scale, translate, compose, invert | Input change versus output change |
| Geometry and trigonometry | Triangle and unit circle | Angle, radius, orientation | Coordinate versus length |
| Calculus | One curve and a moving point | Secants, tangent, signed area, local approximation | Function value versus local rate |
| Linear algebra | Transformed grid | Rank, orientation, invariant directions, projections | A preserved line versus a preserved vector |
| Probability and inference | Distribution and repeated samples | Conditioning, sample size, statistic, estimator | Population spread versus sampling uncertainty |
| Regression and econometrics | Fitted line and residual plot | Intercept, rank, controls, evidence | A fit versus a causal interpretation |
| Data science | Same prediction and loss surface | Feature, gradient, curvature, uncertainty | Better training fit versus generalization |
| Physics | Free-body diagram | Constraints, frames, net force | Velocity versus acceleration |
| Chemistry | Energy profile | Barrier, path, endpoints, temperature | Rate versus equilibrium |
| Biology | Population or trait distribution | Composition, inheritance, sampling | Individual change versus changing composition |
| Ecology | Population trajectories | Capacity, interaction, lag, harvesting | Stock versus rate of change |
| Epidemiology | Abstract population state diagram | Denominators, time windows, aggregate counts | Incidence versus prevalence |
| Microeconomics | Supply and demand | Policy, shocks, conduct, welfare | Curve shift versus movement along a curve |
| Macroeconomics | Stocks, flows and time paths | Price base, investment, depreciation | Nominal versus real change |
| Finance | Cash-flow timeline | Timing, horizon, rate, compounding | Cash amount versus discounted value |
| Mechanical and aerospace engineering | Body and forces | Load, torque, reference point | Net force versus moment |
| Electrical and computer engineering | Circuit or timing diagram | Component, frequency, clock | Transient versus steady state |
| Civil and structural engineering | Beam with supports | Load position, support or span | Local load versus cumulative response |
| Chemical, biomedical and environmental engineering | Control volume | Boundary, source, sink, units | Mass versus concentration |
| Industrial and systems engineering | Queue and resource network | Capacity, arrivals, service | Throughput versus time in system |
| Algorithms and data structures | Array, heap, tree or graph | Visit, compare, swap, insert, remove | Element identity versus storage position |
| Languages and frameworks | Expression and runtime state | Scope, evaluation order, mutation, shape | Spelling versus binding |
| Tools | Working files, pipeline or history graph | Selection, staging, stream direction | Stored content versus name or pointer |
| Theoretical mathematics, later | Definition, witnesses and hypothesis map | Relax one assumption or change the domain | Example versus proof |

## Trace a computation

Use small simulated states with stable data identities. The displays
should be independently inspectable at the same step. These specimens
require no real filesystem or repository mutation.

| Example | Simultaneous views | Expected distinction or result |
| --- | --- | --- |
| Heapsort on $[9,5,8,2,3]$ | Complete binary tree, array, active prefix and comparison counter | Swap the root and last value, shrink the heap and sift down. The array becomes $[8,5,3,2,9]$. The fixed suffix begins at 9. |
| Group means on rows $(A,2),(B,9),(A,4)$ | Source DataFrame, grouped summary and aligned transform | The pandas-style reduction gives A → 3 and B → 9. Broadcasting by group gives $[3,9,3]$ in original order. |
| Join with a repeated key | Two source tables, matched pairs and output | Two left rows and three right rows for one key produce six matched pairs. |
| Code extraction | Source, syntax, bindings and result | Follow `price * quantity` into `subtotal`. A conflicting binding or changed evaluation order needs scrutiny. |
| Git | History, HEAD, index and working copy of one tracked file | Edit v1 to v2, stage, edit to v3, then simulate committing the index. The commit holds v2 while the working copy holds v3. |
| Command line | Argument list, files, standard input, output and errors | Contrast a filename argument with feeding its contents through a pipe. Follow a single line to its destination. |
| Python, JavaScript and other languages | Written expression, language-specific parse, value and references | Test scope and aliasing using each language's own semantics. Similar surface notation alone cannot justify a shared trace. |

## One distinction, several questions

Store the target and expected evidence with the example. Decide what is
hidden before rendering any prompt. Preserve the learner's response,
assistance, uncertainty and revision. A hint request is an observation.
Interpreting it as a misconception is a separate, revisable judgment.

| Task | Withhold or ask | Intended distinction | Evidence after reveal |
| --- | --- | --- | --- |
| Cloze | $a(b+c)=ab+\square$ | Both terms have a multiplier. | Rebuild $ac$ and trace its $a$ to the common factor. |
| Challenge | Does $ab+c$ always work? | A coincidence can mask an invalid rule. | Try $a=1$, then $(2,3,4)$ giving 10 versus 14. |
| Recover the premise | When can both sides be divided by the same scalar? | Valid cancellation versus loss of information | Show what collapses at zero. |
| Spot the pattern | Which part of $\int(2x+3)/q\,dx$ suggests the first step? | Recognition versus carrying out a supplied method | Predict $q'$ and explain the leftover unit. |
| Repair | A derivative of $\sin(x^2)$ is missing something. | Outer derivative versus derivative of the inner argument | Restore $2x$ and bind it to $x^2$. |
| Predict propagation | Which of three matrix outputs will change? | Involvement versus nonzero effect | Name the entry with zero weight, then change that weight. |
| Generate a counterexample | Does a zero Hessian direction force a flat minimum? | Second-order evidence versus higher-order behavior | Exhibit two members of the quartic family. |
| Recover a link | Where did the 2 in portfolio variance come from? | Collecting equal terms versus multiplying one input by 2 | Point to both off-diagonal entries. |
| Explain a guarantee | Must least-squares residuals sum to zero? | The design's column space versus a coincidence | Give a failure and a success without an explicit intercept. |
| Change the context | Do two sellers necessarily charge above cost? | Head count versus strategic choice | Compare the two duopolies under their common assumptions. |
| Name the invariant | Which part of averaging survives more observations? | Independent versus shared error | Transfer the decomposition to a different application with justified assumptions. |
| Read unfamiliar syntax | Which $j$ may I rename and where? | Bound occurrences versus a free index | Rename the binder and all its uses without capturing another variable. |

Vary the prompt by hiding a term, a label, a row, a column, a relationship,
a motion, an assumption or the example itself. Compare the unaided answer
with a later attempt on fresh values. A reference lookup and an independent
success should remain distinguishable.

## What a library entry needs

Try to commission an explanation of $A^{-1}$ using a single entry and
its links. Keep each contribution independently attributable.

| Field | Example material | Query the author or tutor should be able to answer |
| --- | --- | --- |
| Definition and roles | Square $A$, identity $I$, two-sided inverse $B$, $AB=BA=I$ | Which spaces do the maps connect? |
| Prerequisites by purpose | Multiplication for checking, independence for existence, geometry for undoing | Can I explain this without determinants? |
| Conditions and equivalents | For square real matrices, full rank, trivial kernel, nonzero determinant | Which claim changes for rectangular matrices? |
| Syntax and conventions | Superscript $-1$, named map, domain and range | Why is this different from entrywise reciprocals? |
| Example | $A$ has rows $[1,1]$ and $[0,1]$. Its inverse has rows $[1,-1]$ and $[0,1]$. | Can the reader verify both compositions? |
| Boundary case | Rows $[1,1]$ and $[2,2]$ lose a direction. | Can two different inputs have the same output? |
| Views and animation | Solve a system, undo a shear, follow basis vectors | Which presentation accepts these exact parameters? |
| Numerical practice | Nearly dependent columns, sensitivity and solving without an explicit inverse | Does existence imply well-conditioned recovery? |
| Related objects | Left and right inverses, pseudoinverse, projection | Which identities survive the generalization? |
| Practice and transfer | Identify, compute, explain, repair, apply in changed coordinates | Which response distinguishes notation trouble from a mistaken model? |
| Provenance and status | Source revision, conditions, review, adaptation limits and known gaps | Can this be reused, does it need checking or is it just an idea? |

Use the same questions for a Fourier transform, Hessian, eigenpair or
Markov chain. For instance a real quarter-turn is a useful contrast to
a real eigenvector demonstration. Keep the field visible.

## Two books and a tutor

A book owns its narrative. A mathematical object can recur in many
narratives. A learner can revisit the same passage for different reasons.
Keep these three records distinct.

| Link from here | Reverse reading | Evidence to keep |
| --- | --- | --- |
| Definition or proof | Uses or consequences | Exact claim, assumptions and version |
| Instance of a pattern | Examples and specializations | Role substitution and conditions |
| Derived from | Steps that depend on it | Checked operation and correspondence |
| Represented by | Other views of this object | Object revision and conversion limits |
| Requires | Enables | Purpose and teaching route |
| Application or analogy | Foundations or related contexts | Units, model and where the comparison stops |
| Uses this notation | Other conventions | Scope and explicit translation |
| Counterexample | Claim it refutes | A witness satisfying the premises |
| Reader note or model suggestion | Related visits or possible connections | Attribution and review state |

**A concrete test for two authors.** One teaches linear algebra as
geometry, systems and then data. Another starts with a fit and visits
only the pieces of linear algebra the fit needs. Open the same matrix
through both routes, carry a selected column into the second explanation
and come back. Reject incompatible examples with a reason. Let a later
book contribute a backlink without rewriting an earlier author's text.
A revised edition must keep the old visit intelligible.

| Commission for a model | Reuse | Return for the teacher to inspect |
| --- | --- | --- |
| An econometrics student can compute but has forgotten projection. | Same design matrix, fitted vector and residual example | A short geometric detour, its prerequisites, and an unaided return question |
| An engineer understands matrices but is new to random errors. | One weighted sum and covariance decomposition | A sensor example, a limiting case, a counterexample to independent averaging |
| A mechanics class knows algebra, trigonometry and slopes. | The collision, force plot and signed areas | Introduce arrows before components. Flag every hidden calculus assumption and avoid testing a deferred skill. |
| Teach the same class with calculus next term. | Same demonstration, predictions and main story | Show what can now be generalized, which approximations disappear and which exercises really change. |

Expose a bounded inventory of objects, relations, explanations, transitions,
references, diagnostics, example ranges, teacher constraints and evidence
of prior help. Retrieve by **the question to be answered**. Mark checked
reuse, a constrained adaptation and a proposed addition separately.
Return unresolved bindings as repair gaps. Try a September question
revisited in November and resolved in February. Preserve the first attempt
and the promised return. Do this with authored examples before connecting
a learner history, a live model or any scheduler.
