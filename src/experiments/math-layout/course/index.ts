import "../night/night.css";
import "./course.css";
import { LayoutGap } from "../layout-values.ts";
import {studies} from "../studies/index.ts";

type Reading = { pause?(): void; dispose(): void };
export type Lesson = {
  id: string; area: string; title: string; question: string;
  open(): Promise<{ mount(root: HTMLElement): Reading }>;
};

const lessons: readonly Lesson[] = [
  { id:"spring", area:"Mechanics", title:"Where is the mass moving fastest?",
    question:"Release the mass. Try to stop it where the spring is relaxed, then read all three graphs at that instant.",
    open:()=>import("./spring.ts") },
  { id:"loss", area:"Mechanics", title:"Does more damping always stop the mass sooner?",
    question:"Compare the first return from the same release. Find the boundary between oscillation and a slow approach.",
    open:()=>import("./loss.ts") },
  { id:"drive", area:"Mechanics", title:"What keeps the oscillation growing?",
    question:"Compare a periodic push with the motion it sustains. Try an exact match with no drag, then add damping.",
    open:()=>import("./drive.ts") },
  { id:"modes", area:"Mechanics", title:"How many ways can two masses move?",
    question:"Pull one mass and let go. Isolate each of the two patterns, then combine them at the same time.",
    open:()=>import("./modes.ts") },
  { id:"lesson", area:"Teaching", title:"What does this student need first?",
    question:"Choose a goal and a background. Try a shorter path, add a detour or change the order. Check what the student will see.",
    open:()=>import("./compose.ts") },
  { id:"spring-practice", area:"Practice", title:"Can you predict the motion?",
    question:"Make one prediction before seeing the plot. Check the reasoning, then try the same idea with a different release.",
    open:()=>import("./spring-practice.ts") },
  { id:"share", area:"Teaching", title:"What travels with a lesson?",
    question:"Edit the compact source. Check the steps and the prediction, then open either reading from its own link.",
    open:()=>import("./share.ts") },
  { id:"author-trial", area:"Teaching", title:"What changes when a student already knows the chain rule?",
    question:"Choose which rules to assume. Change the letter for a substitution and see where the new name travels.",
    open:()=>import("./author-trial.ts") },
  { id:"tall-math", area:"Typesetting", title:"How does a root grow?",
    question:"Inspect a glyph or a rule. Compare the same expression at full size and with two ways of shrinking nested material.",
    open:()=>import("./tall-math.ts") },
  { id:"lines", area:"Linear algebra", title:"Can we multiply in blocks?",
    question:"Follow one pair of entries through a dot product. Group the same entries into blocks and check the two partial sums.",
    open:()=>import("./lines.ts") },
  { id:"same-input", area:"Typesetting", title:"Where do the three readings differ?",
    question:"Compare KP Equation, KaTeX and MathJax on the same input. Look for a change in the ink, the occupied space or the baseline.",
    open:()=>import("./same-input.ts") },
  { id:"macros", area:"Notation", title:"What does this symbol mean?",
    question:"Choose a symbol to trace it back to the source. Try another spelling or declare what f means.",
    open:()=>import("./macros.ts") },
  { id:"shelf", area:"Reference", title:"Where else does this idea appear?",
    question:"Select a part in either form. Follow it to its definition, then return through the list of uses.",
    open:()=>import("./shelf.ts") },
  { id:"factor", area:"Algebra", title:"Which x can we cancel?",
    question:"Follow both copies into one factor. Remove the second x from the numerator or try a zero divisor.",
    open:()=>import("./factor.ts") },
  { id:"substitute", area:"Algebra", title:"Where does the input go?",
    question:"Follow a single argument into every place that uses it. Swap the order, then test what happens when two variables share a name.",
    open:()=>import("./substitute.ts") },
  { id:"square", area:"Algebra", title:"What stays fixed while we complete the square?",
    question:"Pick a point on the curve. Watch the two sides of the equation change and check their difference at that point.",
    open:()=>import("./square.ts") },
  { id:"matrix-path", area:"Linear algebra", title:"Can the map be undone?",
    question:"Read the rows as output coordinates and the columns as new unit directions. Compare a shear with a map that loses a dimension.",
    open:()=>import("./matrix-path.ts") },
  { id:"rules", area:"Calculus", title:"Which rule fits the expression?",
    question:"Compare the patterns in both directions. In the worked example, look for the factor that turns a derivative into a substitution.",
    open:()=>import("./rules.ts") },
  { id:"linear", area:"Linear algebra", title:"What can the matrix tell us?",
    question:"Compare the shapes that let two matrices work together, or inspect the curvature data that helps classify a stationary point.",
    open:()=>import("./linear.ts") },
  { id:"probability", area:"Statistics", title:"Which assumptions change the answer?",
    question:"Try one observation in two models. Then look at the same data under different sampling designs.",
    open:()=>import("./probability.ts") },
  { id:"models", area:"Models", title:"What changes with one assumption?",
    question:"Follow price and quantity through a cost increase, or compare the paths of two systems that start at the same value.",
    open:()=>import("./models.ts") },
  { id:"drills", area:"Practice", title:"Can you reconstruct the missing part?",
    question:"Recall a detail from a reference, challenge a claim, then try the idea with new inputs.",
    open:()=>import("./drills.ts") },
  { id:"pressure", area:"Calculus", title:"Which power changes when y stays fixed?",
    question:"Take a partial derivative with respect to x. Try one entry, then follow the same rule along the row or across the whole table.",
    open:()=>import("./pressure.ts") },
  { id:"integral", area:"Integration", title:"What does the extra one contribute?",
    question:"Only part of the numerator matches a derivative. Follow the remaining 1 through the calculation.",
    open:()=>import("./integral.ts") },
  { id:"area", area:"Calculus", title:"Why is the derivative a height?",
    question:"Move b to change the shaded area. Then keep b still and follow the thin strip at the right edge.",
    open:()=>import("./area.ts") },
  ...studies
];

const host = document.querySelector<HTMLElement>("#course")!;
const chosen = new URLSearchParams(location.search).get("view");
let reading: Reading | undefined;
let retired = false;

async function load() {
  host.replaceChildren();
  if (chosen === null) {
    host.className="index";
    const entries=lessons.map(({area,id,title,question})=>({href:"?view="+id,area,title,question}));
    entries.push({href:"compiled.html",area:"Prepared lesson",title:"A spring on a track",
      question:"Open a fixed release. Read every step and play back the curves without the editor."});
    for(const {area,href,title,question} of entries) {
      const link=document.createElement("a");
      link.href=href;
      const topic=document.createElement("span"), name=document.createElement("strong"), note=document.createElement("span");
      topic.textContent=area; topic.className="eyebrow";
      name.textContent=title; note.textContent=question;
      link.append(topic,name,note);
      host.append(link);
    }
    return;
  }
  const lesson=lessons.find(l=>l.id===chosen);
  if(!lesson)throw new LayoutGap("view","Choose a listed lesson.");
  document.title=lesson.title+" · Kinetic Press";
  document.querySelector("h1")!.textContent=lesson.title;
  document.querySelector(".lead")!.textContent=lesson.question;
  host.dataset["lesson"]=lesson.id;
  const {mount}=await lesson.open();
  if(retired)return;
  reading=mount(host);
  await document.fonts.ready;
}
document.addEventListener("visibilitychange",()=>{if(document.hidden)reading?.pause?.();});
window.addEventListener("pagehide",event=>{
  if(event.persisted)return reading?.pause?.();
  retired=true;
  reading?.dispose();
  reading=undefined;
});
load().catch((error:unknown)=>{
  host.setAttribute("role","alert");
  host.textContent=error instanceof LayoutGap ? error.path+" · "+error.message : "Cannot show this lesson. "+String(error);
}).finally(()=>host.setAttribute("aria-busy","false"));
