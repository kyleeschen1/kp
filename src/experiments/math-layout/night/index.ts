import "./night.css";
import { LayoutGap } from "../layout.ts";

type Handle = { pause?: () => void; dispose(): void };
type Study = { id: string; group: string; title: string; question: string } & (
  { open(): Promise<{ mount(root: HTMLElement): Handle }> } | { path: "prepared.html" }
);

const studies: readonly Study[] = [
  { id: "same-function", group: "Equation & graph", title: "When does the line move?",
    question: "Watch the point at b = 0. First distribute the factor, then change c from 3 to 5.",
    open: () => import("./same-function.ts") },
  { id: "latex-input", group: "Authoring", title: "Where did the two copies come from?",
    question: "Read the LaTeX or build the equation directly. After distribution, trace each factor back to its source.",
    open: () => import("./latex-input.ts") },
  { id: "live-layout", group: "Geometry", title: "Inside the fraction, free to move",
    question: "Choose a destination. Compare the live letter with its pinned place in the equation, then lift the whole numerator.",
    open: () => import("./live-layout.ts") },
  { id: "whole-factor", group: "Moving a fraction", title: "Which x came from the sum?",
    question: "Follow the fraction as it branches. Select a numerator or denominator, then follow the other copy back to its origin.",
    open: () => import("./whole-factor.ts") },
  { id: "near-misses", group: "Calculus · Compare", title: "What does the extra 1 change?",
    question: "Line up the numerator with the derivative of the denominator. Predict which integral disappears when 3 becomes 2.",
    open: () => import("./near-misses.ts") },
  { id: "matrix-impact", group: "Linear algebra · An edit", title: "Two zeros, two different reasons",
    question: "Raise a₂₃ by 2. Select a cell in C to trace its dot product. Then change the weight b₃₂ and repeat the edit.",
    open: () => import("./matrix-impact.ts") },
  { id: "ask-here", group: "Reading notation", title: "Ask about this letter",
    question: "Play the step or move to Distribute. Select either a, follow it back to the grouped expression, then press Escape twice.",
    open: () => import("./ask-here.ts") },
  { id: "missing-factor", group: "Practice · A missing term", title: "What belongs in the blank?",
    question: "Complete the identity for all real values. Explain where each letter in your answer comes from.",
    open: () => import("./missing-factor.ts") },
  { id: "root-growth", group: "Case 02 · Indexed radical", title: "Can the root grow in one piece?",
    question: "Follow the corner where the stem meets the roof. First widen the expression, then make it taller. Each stop is a different expression.",
    open: () => import("./root-growth.ts") },
  { id: "triangle", group: "Geometry · Linked readings", title: "Can the label leave the graph?",
    question: "Send Δy into the slope fraction. Then keep the diagram labeled while a second reading travels into the distance formula.",
    open: () => import("./triangle.ts") },
  { id: "market", group: "Economics · Compare markets", title: "Same demand, different choices",
    question: "Raise the cost of each unit by 3. Compare the two duopolies, then choose rows for a guided walk across all five markets.",
    open: () => import("./market.ts") },
  { id: "indices", group: "Notation · Seven readings", title: "How much does one j mean?",
    question: "Choose a subscript. Follow it to the counter, the pair of values it selects and the output of the whole sum.",
    open: () => import("./indices.ts") },
  { id: "vacant-row", group: "Layout · KP and CSS Grid", title: "What happens to the empty row?",
    question: "Insert a column and lift row B. Watch the space below it close and reopen before the row returns. End by transposing the table.",
    open: () => import("./vacant-row.ts") },
  { id: "blocks", group: "Matrix · Changing the unit", title: "Where does one entry go when we fold a matrix?",
    question: "Follow a₂₃ into a row, a column and a block. Open just the last pair and see why the two cuts have to match.",
    open: () => import("./blocks.ts") },
  { id: "square", group: "Diagram · Two paths", title: "Do both paths give the same answer?",
    question: "Fold the square into a diamond. Change the last map and try two inputs before deciding whether the diagram commutes.",
    open: () => import("./square.ts") },
  { id: "prepared-player", group: "Playback · Case 01", title: "What does the player need?",
    question: "Play the same fraction from a saved layout or build it in the browser. Compare the work in each case.",
    path: "prepared.html" },
  { id: "syntax-to-code", group: "JavaScript · Extract a name", title: "Where did the multiplication go?",
    question: "Move price × quantity into its own declaration. Follow the addition when the code wraps and see where the new name is read.",
    open: () => import("./syntax-to-code.ts") },
  { id: "enclosures", group: "Case 12 · Tall brackets", title: "How do we make room for a third row?",
    question: "Watch the two corners of each bracket. Stop halfway to see how the straight section fills the gap before the new row enters.",
    open: () => import("./enclosures.ts") },
  { id: "cycle", group: "Calculus · Derivatives", title: "When does sine come back?",
    question: "Choose a function and take one derivative at a time. Fold the rows into a cycle, then try an unfamiliar order.",
    open: () => import("./cycle.ts") },
  { id: "quadratic", group: "Graphs · Rewriting and shifting", title: "Which vertex moves?",
    question: "Expand (x + 1)² and translate x². Compare a moving point with the output at a fixed input.",
    open: () => import("./quadratic.ts") },
  { id: "depth-box", group: "Linear algebra · Depth", title: "Where does this zero belong?",
    question: "Choose one product in the stack. Find it in a flat layer and in the sum that produces a single entry of AB.",
    open: () => import("./depth-box.ts") },
  { id: "impulse", group: "Mechanics · One event, four readings", title: "What happens after the first second?",
    question: "A body of constant mass starts at rest. Read the shaded area, then switch from horizontal momentum to both directions without changing time.",
    open: () => import("./impulse.ts") },
  { id: "spectrum", group: "Fourier · Four samples", title: "Can different signals look the same?",
    question: "Track one frequency bin through four signed contributions. Switch between A and B at the same sample, then try the constant signal C.",
    open: () => import("./spectrum.ts") },
  { id: "curvature", group: "Calculus · Second derivatives", title: "What does a zero eigenvalue leave open?",
    question: "Keep the Hessian at the origin fixed. Pick one of its two directions, then change the coefficient of y⁴ and follow the same point in three views.",
    open: () => import("./curvature.ts") },
  { id: "network", group: "Diagrams · Moving endpoints", title: "How many moves from C to F?",
    question: "Follow the cycle when the graph changes shape. A copy of t² becomes a new stop on the way to F. Watch both ends of every arrow as the direct route closes.",
    open: () => import("./network.ts") },
  { id: "prose", group: "Typesetting · Surrounding text", title: "Does the next paragraph move?",
    question: "Try Lift and Split at both widths. Follow the first word after the inline expression, then the line below the fraction. Select the a in either place.",
    open: () => import("./prose.ts") },
  { id: "books", group: "Two books · A quadratic form", title: "Where does the 2 come from?",
    question: "Choose either off-diagonal entry. Follow it into a book that starts with variance, unfold the middle term and return to the exact entry you chose.",
    open: () => import("./books.ts") },
  { id: "residuals", group: "Statistics · Least squares", title: "Must the residuals sum to zero?",
    question: "Compare three ordinary least-squares fits. Change one observation, then try a different design without the worked examples.",
    open: () => import("./residuals.ts") },
  { id: "noise", group: "Statistics · Shared error", title: "Can enough readings remove the error?",
    question: "Increase the count from one to ten thousand. Watch the variance approach its limit, then switch the common shift in one batch.",
    open: () => import("./noise.ts") },
  { id: "heap", group: "Algorithms · One extraction", title: "Where does the 3 go?",
    question: "Take the largest value out of a max heap. Select any value in the tree or the array to follow it through the swap and the sift.",
    open: () => import("./heap.ts") },
  { id: "two-paints", group: "Rendering · One prepared fraction", title: "Can the same motion drive two renderers?",
    question: "Pause with the second a in flight. Check its position in both views, then open the camera to see which labels stay reachable after a turn.",
    open: () => import("./two-paints.ts") },
  { id: "tool-traces", group: "Tools · Four short readings", title: "What reaches the next step?",
    question: "Follow one row into a group, a join or a stream. Then compare a staged file with an edit that happened later. These examples run on invented data.",
    open: () => import("./tool-traces.ts") },
  { id: "object-records", group: "Author’s desk · Two objects", title: "What can a teacher reuse?",
    question: "Choose an object and a teaching purpose. Read the example, inspect its evidence, then open the exact material a tutor could receive.",
    open: () => import("./object-records.ts") },
  { id: "teacher-routes", group: "Teaching · One collision", title: "What changes when the class knows calculus?",
    question: "Keep both pushes and the same prediction. Switch the method, then compare what you can ask about a rising force.",
    open: () => import("./teacher-routes.ts") },
  { id: "market-inverse", group: "Economics · Evidence", title: "Price went up. What happened?",
    question: "Choose one record. Look up sales, then seller receipts. Decide what you would still need to know. Open any account to see the argument.",
    open: () => import("./market-inverse.ts") },
];

const root = document.querySelector<HTMLElement>("#study")!;
const footer = document.querySelector("footer")!;
const active = new URLSearchParams(location.search).get("view");
let handle: Handle | undefined;
let retired = false;

function link(study: Study, label: string) {
  const anchor = document.createElement("a");
  anchor.href = "path" in study?study.path:"?view=" + study.id;
  anchor.textContent = label;
  return anchor;
}

function index() {
  root.className = "index";
  for (const item of studies) {
    const row = link(item, "");
    const group = document.createElement("span"), title = document.createElement("strong");
    const question = document.createElement("span");
    group.className = "eyebrow";
    group.textContent = item.group;
    title.textContent = item.title;
    question.textContent = item.question;
    row.append(group, title, question);
    root.append(row);
  }
  footer.hidden = true;
}

async function open() {
  if (active === null) return index();
  const study = studies.find(s => s.id === active);
  if (!study) throw new LayoutGap("view", "Unknown study. Choose a question from All studies.");
  if ("path" in study) {
    location.replace(study.path+location.search);
    return;
  }
  document.title = study.title + " · Kinetic Press";
  document.querySelector("#series")!.textContent = "Math layout lab   /   " + study.group;
  document.querySelector("h1")!.textContent = study.title;
  document.querySelector(".lead")!.textContent = study.question;
  const next = studies[studies.indexOf(study) + 1];
  if (next) footer.append(link(next, next.title + " →"));
  const { mount } = await study.open();
  if (retired) return;
  handle = mount(root);
  await document.fonts.ready;
}

document.addEventListener("visibilitychange", () => { if (document.hidden) handle?.pause?.(); });
window.addEventListener("pagehide", event => {
  if (event.persisted) return handle?.pause?.();
  retired = true;
  handle?.dispose();
  handle = undefined;
});
open().catch((error: unknown) => {
  root.setAttribute("role", "alert");
  root.textContent = error instanceof LayoutGap ? error.path + " · " + error.message :
    "Could not open this study. " + String(error);
}).finally(() => root.setAttribute("aria-busy", "false"));
