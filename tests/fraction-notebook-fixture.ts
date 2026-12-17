import { readFileSync } from 'node:fs';

import { importFractionReading, readSteps } from '../src/fraction-notebook/model.ts';

// Captions change between readings. Bind edits to the intended mathematical
// moment, keeping the first caption in its separately editable slot.
export function fractionAnnotation(canonical: string, content: string, invalidFocus = false) {
  const { definition, notebook } = importFractionReading(canonical);
  const story = notebook.cells.find(cell => cell.type === 'story');
  const index = definition.beats.findIndex(beat => beat.id === 'equation.fractional-linear.right-simplified');
  if (story?.type !== 'story' || index <= 0) throw new Error('Missing right-simplified moment');
  const steps = readSteps(story.source, definition.beats.length, story.caption.text);
  const old = steps[index]!.content;
  if (old === content) throw new Error('Fixture must change the caption');
  const source = JSON.stringify({ steps: steps.map((step, i) => {
    if (i === 0) return { title: step.title, focusRefs: step.focusRefs };
    return i === index ? { ...step, content, focusRefs: invalidFocus ? ['missing.target'] : step.focusRefs } : step;
  }) }, null, 2);
  return { old, source };
}

// The published v1 shape, independent of the v2 importer/migration.
export function fractionV1Fixture() {
  const source = readFileSync(new URL('../content/authoring/algebra/fractional-linear-reasoning.article.md', import.meta.url), 'utf8');
  const match = /```kp-animation-story\s*\n([\s\S]*?)\n```/.exec(source)!;
  const definition = JSON.parse(match[1]!);
  const id = (n: number) => `20000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
  let next = 2;
  const prose = (text: string) => text.trim().split(/\n\s*\n/).filter(Boolean).map(text => ({
    id: id(next++), type: text.startsWith('# ') ? 'heading' : 'paragraph', content: [{ text: text.replace(/^# /, '').trim(), marks: [] }]
  }));
  const before = prose(source.slice(0, match.index));
  const story = { id: id(next++), type: 'story', source: JSON.stringify({ steps: definition.beats.map((b: { title: string; content: string; focusRefs: string[] }) => ({ title: b.title, content: b.content, focusRefs: b.focusRefs })) }, null, 2) };
  return { schemaVersion: 1, id: id(1), revision: 7, cells: [...before, story, ...prose(source.slice(match.index + match[0].length))] };
}
