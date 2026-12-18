# Kinetic Press

Kinetic Press is a notebook for authoring technical explanations. A reader
can follow a particular transformation, explore another representation and
come back to the same mathematical question. The [matrix example](docs/project/reviews/2026-12-16-kp-stewardship.md#the-next-decision)
connects editing, explanation, reuse and return.

## Find your place

**[Start here · KP educational charter](docs/project/strategy.md)** — Why study mathematics alongside AI? What should learners be able to see for themselves?

**[Try the connected notebooks](docs/project/reviews/2026-12-18-connected-notebooks.md#try-the-connected-notebooks)** — Follow a prediction into the algebra, come back to the same column, or open one passage as an editable notebook.

- [Roadmap](docs/project/roadmap.md) and [active thread](docs/project/threads/co-creative-practice.md) give the current direction and next review.
- [Stewardship review](docs/project/reviews/2026-12-16-kp-stewardship.md) explains the code, the December maintenance changes, security findings, checkout layout and outstanding verification.
- [Project memory](docs/project/README.md) explains where decisions, ideas and executable work belong.
- [Local development](docs/development-server.md) describes the persistent product server. A linked checkout can have different code and dependencies from that server.

## Author a math notebook

From the stewardship checkout, find a worked example by topic or exact ID.
Use the suggested command for a fresh document. Change the numeric inputs
and prose with the four-argument form below.

```sh
npm run --silent find:math -- "Why does order matter?"
npm run --silent author:notebook -- --example reference.composition
```

Search uses library keywords. It reports unsupported topics and labels
reference-only material. A capability match gives a starting document.
Run the named command in the editor on the selected object to apply it.

Run this from the candidate checkout. It writes an ordinary notebook to
standard output. Save it to a new JSON file to keep its generated IDs.

```sh
npm run --silent author:notebook -- matrix 2,-1,1,2,1,2 \
  "Why does the result point straight up?" \
  "Change the second coordinate to -2. Which contributions now reinforce?"
```

Each invocation creates an independent document. Reopen the saved file to
continue editing it. Open `/experiments/fraction-notebook/?notebook=matrix`
or replace `matrix` with `composition`, `projection` or `quadratic`. Derivatives
and tangents use the quadratic editor. Press **Ctrl-X Ctrl-X**, search for
**Open exported** and select the matching JSON file. Bookmark the resulting
document URL for local return. The file travels across machines, the URL
alone does not. A conflicting saved draft blocks import.

| First argument | Values in order |
|---|---|
| `matrix` | 2×2 matrix by rows, then x and y |
| `projection` | First vector x and y, then second vector x and y |
| `composition` | First 2×2 matrix by rows, then the second |
| `quadratic`, `derivative` | a, b, c of ax² + bx + c |
| `tangent` | a, b, c and the x coordinate of contact |

## Check a change

For the authoring feedback loop, run `npm run check:notebook-authoring`. For the
library import boundaries, run `npm run check:imports`. Both use one worker.
To select checks for a known path, start with
`npm run verify:impact -- --path src/math-discovery/catalog.ts --mode discovery`.
Inspect the selection before adding `--run`. Unknown or mixed paths can
select full verification. The quick checks alone do not qualify a release.

```sh
git branch --show-current
npm run git:hygiene
npm run check:maintenance
npm run verify:impact -- --path src/fraction-notebook/storage.ts
```

Run these from the checkout containing the change. The maintenance command
runs focused Node tests with one worker, including a temporary loopback chat
fixture. It requires no browser, model session or paid call. The last command
prints the verification plan for an example path. Substitute the file you
changed. Promotion still requires the selected broader checks.

Run `npm ci` in each checkout. Notebook development and the maintenance
suite work without a Theseus installation. For workflow commands and the
release check, put the trusted Theseus CLI on your PATH and run
`npm run theseus -- workspace validate`. You can also read a stored run offline with
`npm run --silent loop:status -- --contract <run-contract-id>`.

To check the current checkout while the persistent product stays open, run
`npm run visual:notebook-isolated`. Playwright starts temporary servers on
4173 and 4174 and runs one Chromium worker. Chat uses empty, read-only state
or an explicit mock peer. The regular preview on port 8000 is independent.

## Follow an explanation

| Question | Start here |
|---|---|
| What can an author discover? | [Library](src/math-discovery/library.ts) and [commands](src/editor-commands/registry.ts) |
| What survives editing and reload? | [Notebook model](src/fraction-notebook/model.ts), [editor](src/fraction-notebook/editor.ts) and [storage](src/fraction-notebook/storage.ts) |
| What is shared across views? | [Matrix bindings](src/fraction-notebook/matrix-reuse-data.ts) and [projection runtime](src/fraction-notebook/projection-runtime.ts) |
| Who owns a visible animation? | [Occurrence playback](src/fraction-notebook/explanation-playback.ts), [projection player](src/projection-explanation/player.ts) and [composition player](src/composition-explanation/player.ts) |
| What reaches a reader? | [Reader](src/reader/app/exemplar-entry.ts), [reference shelf](src/matrix-reference/geometry-view.ts) and [entry ownership](src/architecture/kp-application-entry-ownership.ts) |
