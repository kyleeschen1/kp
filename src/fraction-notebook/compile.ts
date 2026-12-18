import { compileKpFractionalLinearEquationLesson } from '../reader/compiler/fractional-linear-equation-lesson.ts';
import { compileKpFractionalLinearEquationLessonModel } from '../reader/compiler/fractional-linear-equation-lesson-model.ts';
import { fractionalReadingCommentary } from '../reader/compiler/fractional-reading-commentary.ts';
import { importFractionReading, readNotebook, readSteps, type ContentBlock, type Definition, type FractionNotebook, type Inline } from './model.ts';
import { projectionText } from './inline-source.ts';
import { fail } from './json.ts';

// Inline projection validates TeX with the rendering adapter. Keep it on
// the compilation path so reading a v3 document does not load KaTeX.
export function projectReading(doc: FractionNotebook, definition: Definition): string {
  const prose = (content: readonly Inline[], heading = false) => {
    const raw = projectionText(content);
    if (/\n|```|\[\[/.test(raw)) return fail('Use a new paragraph for line breaks; semantic directives belong in the animation cell.');
    if (!heading && /^\s*#/.test(raw)) return fail('Use the optional block title for a heading.');
    return (heading ? '# ' : '') + (raw.trim() || '\u00a0');
  };
  const projectBlock = (b: ContentBlock): string => [b.title ? prose(b.title.content) : '', prose(b.content), ...b.children.map(projectBlock)].filter(Boolean).join('\n\n');
  const cells = doc.cells.map(cell => {
    if (cell.type === 'mathObject' || cell.type === 'matrixObject' || cell.type === 'projectionObject' || cell.type === 'compositionObject') return fail('Mathematical objects use the selected mathematical notebook preview.');
    if (cell.type === 'story') {
      const steps = readSteps(cell.source, definition.beats.length, cell.caption.text);
      const story = { ...definition, beats: definition.beats.map((beat, index) => ({ ...beat, ...steps[index] })) };
      return '```kp-animation-story\n' + JSON.stringify(story, null, 2) + '\n```';
    }
    return cell.type === 'articleHeader' ? prose(cell.title.content, true) : projectBlock(cell);
  });
  if (doc.cells[0]?.type !== 'articleHeader') cells.unshift('# Fraction notebook');
  return cells.join('\n\n') + '\n';
}

/** The existing fraction compiler admits meaning and targets. The editor never
 * manufactures an animation from its own text or serialized renderer state. */
export function compileFractionNotebook(value: unknown, canonical: string) {
  const notebook = readNotebook(value), { definition } = importFractionReading(canonical);
  if (!notebook.cells.some(c => c.type === 'story')) throw new Error('This fraction preview requires its animation. The content-only draft remains editable.');
  const markdown = projectReading(notebook, definition);
  const model = compileKpFractionalLinearEquationLessonModel(markdown);
  const notes = fractionalReadingCommentary(model.document, model.animation);
  // Compiling the complete page also validates the fixed passage/operation topology.
  compileKpFractionalLinearEquationLesson(markdown);
  const story = notebook.cells.find(c => c.type === 'story')!;
  if (story.type !== 'story') throw new Error('Missing story');
  const steps = readSteps(story.source, definition.beats.length, story.caption.text);
  return { notebook, notes, beats: definition.beats.map((beat, index) => ({ ...beat, ...steps[index] })) };
}
export function fractionPreviewPage(canonical: string): string {
  return compileKpFractionalLinearEquationLesson(canonical).html
    .replace('</head>', '<link rel="stylesheet" href="/src/fraction-notebook/preview.css">\n</head>')
    .replace('<body', '<body data-kp-fraction-notebook-preview="true"');
}
