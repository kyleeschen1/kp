import { sha256 } from '../kernel/sha256.ts';
import { uuid } from '../notebook/model.ts';
import { authorNotebook, notebookParagraph } from './author.ts';
import { matrixOccurrence } from './matrix-data.ts';
import { readNotebook, type FractionNotebook } from './model.ts';
import { JourneyGap, pinMember, type JourneyMember } from './journey-address.ts';
import { journeyKey, resolveJourney, type Guide, type Journey, type Passage } from './journey-compose.ts';

type Model =
  | { kind: 'matrix'; member: Exclude<JourneyMember, 'projection' | 'composition' | 'quadratic' | 'tangent' | 'derivative'>;
      view: 'graph' | 'columns' | 'equation'; values: readonly [number, number, number, number, number, number] }
  | { kind: 'projection'; view: 'inputs' | 'explanation'; values: readonly [number, number, number, number] }
  | { kind: 'composition'; view: 'inputs' | 'explanation'; values: readonly [number, number, number, number, number, number, number, number] }
  | { kind: 'derivative' | 'quadratic'; view: 'graph' | 'equation'; values: readonly [number, number, number] }
  | { kind: 'tangent'; view: 'graph' | 'equation'; values: readonly [number, number, number, number] };

interface Draft extends Omit<Passage, 'at' | 'question' | 'answer'> {
  readonly question: string;
  readonly answer: string;
  readonly model: Model;
}

export interface LessonPart { readonly passage: Passage; readonly notebook: FractionNotebook }

// UUIDv8 from a named author slot, independent of route order, prose or value.
// Applied only to new curated sources. Never re-key a learner's saved notebook.
function namedId(key: string, role: string) {
  const h = sha256('kp.notebook.v3/' + key + '/' + role);
  return uuid([h.slice(0, 8), h.slice(8, 12), '8' + h.slice(13, 16), 'a' + h.slice(17, 20), h.slice(20, 32)].join('-'));
}

export function lessonPart(draft: Draft): LessonPart {
  const { question, answer, model, ...info } = draft;
  const key = journeyKey(info.id);
  const identify = (role: string) => namedId(key + '/' + model.kind, role);
  const notebook = authorNotebook(model.kind, model.values.map(String), question, answer, identify);
  const cell = notebook.cells.find(c => {
    if (c.type === 'matrixObject')
      return matrixOccurrence(notebook.matrixResources ?? [], c.resource, c.occurrence).view.view === model.view;
    if (c.type === 'mathObject')
      return c.view === model.view && notebook.mathematics?.resources.some(r => r.id === c.resource && r.kind === model.kind);
    return (c.type === 'projectionObject' || c.type === 'compositionObject') && c.view === model.view;
  });
  if (!cell) throw new JourneyGap('unsupported-view', 'Choose a registered notebook view for ' + key + '.');
  const at = pinMember(notebook, cell.id, model.kind === 'matrix' ? model.member : model.kind);
  return { passage: { ...info, at, question: identify('question'), answer: identify('answer') }, notebook };
}

// A second question can inspect another occurrence of the very same product.
// Both references move to the complete, newly authored document together.
export function secondLook(first: LessonPart, next: Omit<Draft, 'model'> & {
  readonly view: 'equation' | 'columns' | 'graph'; readonly member: Extract<Model, { kind: 'matrix' }>['member'];
}): readonly [LessonPart, LessonPart] {
  const { question, answer, view, member, ...info } = next;
  const q = notebookParagraph(namedId(next.id, 'question'), question);
  const a = notebookParagraph(namedId(next.id, 'answer'), answer);
  const notebook = readNotebook({ ...first.notebook, cells: [...first.notebook.cells, q, a] });
  const original = first.passage.at;
  const cell = notebook.cells.find(c => c.type === 'matrixObject' && c.resource === original.resource
    && matrixOccurrence(notebook.matrixResources ?? [], c.resource, c.occurrence).view.view === view);
  if (!cell) throw new JourneyGap('unsupported-view', 'Add the requested view to this matrix notebook.');
  return [
    { notebook, passage: { ...first.passage, at: pinMember(notebook, original.nodeId, original.member) } },
    { notebook, passage: { ...info, at: pinMember(notebook, cell.id, member), question: q.id, answer: a.id } }
  ];
}

export function assembleGuide(info: Omit<Guide, 'passages' | 'route'>, main: readonly LessonPart[],
  optional: readonly LessonPart[] = []): Journey {
  const all = [...main, ...optional];
  const guide: Guide = { ...info, route: main.map(r => r.passage.id), passages: all.map(r => r.passage) };
  const notebooks = new Map<string, FractionNotebook>();
  for (const { notebook } of all) {
    const prior = notebooks.get(notebook.id);
    if (prior && JSON.stringify(prior) !== JSON.stringify(notebook))
      throw new JourneyGap('source-conflict', 'Choose the same revision each time you use this notebook.');
    notebooks.set(notebook.id, notebook);
  }
  return resolveJourney({ guide, notebooks: [...notebooks.values()] }).journey;
}
