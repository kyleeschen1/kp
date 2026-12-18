import { newId, type UUID } from '../notebook/model.ts';
import {
  createQuadraticResource, editCoefficient, deriveMathResource, editTangent, mathDraftError,
  defaultMathViewport, type MathResource
} from '../notebook/math-model.ts';
import { createCompositionResource } from '../composition-explanation/resource.ts';
import { createProjectionResource } from '../projection-explanation/resource.ts';
import { createInsertedMatrix } from './matrix-source.ts';
import { FractionNotebookGap, readNotebook, proseText, type Cell, type FractionNotebook } from './model.ts';
import { examples, type ExampleKind } from './notebook-examples.ts';
export { examples, type ExampleKind };

// Use named slots only for authored fixtures. Fresh notebooks, including
// two created from the same command, must still get independent identities.
type Identify = (role: string) => UUID;
export function notebookParagraph(id: UUID, text: string): Cell {
  if (!text.trim()) throw new FractionNotebookGap('Provide both an opening question and a return prompt.');
  return { type: 'block', id, metadata: {}, kind: 'paragraph', title: null, content: [proseText(text)],
    children: [], layout: 'flow', folded: false };
}
function checked(resource: MathResource) {
  const problem = mathDraftError(resource);
  if (problem) throw new FractionNotebookGap(problem);
  return resource;
}

export function authorNotebook(kind: ExampleKind, values: readonly string[], question: string, revisit: string,
  identify: Identify = newId): FractionNotebook {
  if (!Object.hasOwn(examples, kind)) throw new FractionNotebookGap('Choose a registered example.');
  const fields = examples[kind].fields;
  if (values.length !== fields.split(',').length || values.some(v => typeof v !== 'string' || !v.trim()))
    throw new FractionNotebookGap(`Provide ${fields} for ${kind}.`);
  const frame = (role: string) => ({ id: identify('cell.' + role), metadata: {}, folded: false });
  function assemble(resources: Omit<FractionNotebook, 'id' | 'schemaVersion' | 'revision' | 'cells'>, cells: Cell[]) {
    return readNotebook({ schemaVersion: 3, id: identify('notebook'), revision: 0, ...resources,
      cells: [notebookParagraph(identify('question'), question), ...cells, notebookParagraph(identify('answer'), revisit)] });
  }
  switch (kind) {
    case 'matrix': {
      const base = createInsertedMatrix({ a00: values[0]!, a01: values[1]!, a10: values[2]!, a11: values[3]!,
        x: values[4]!, y: values[5]! }, ['equation', 'graph', 'columns']);
      const matrix = identify('matrix'), vector = identify('vector'), result = identify('result');
      const row = { ...base, id: identify('product'), matrix: { ...base.matrix, id: matrix }, vector: { ...base.vector, id: vector },
        result: { ...base.result, id: result, matrix, vector },
        occurrences: base.occurrences.map(o => ({ ...o, id: identify('occurrence.' + o.view), resource: result })) };
      return assemble({ matrixResources: [row] }, row.occurrences.map(o => ({
        ...frame(o.view), type: 'matrixObject', resource: row.id, occurrence: o.id
      })));
    }
    case 'projection': {
      const pair = { ...createProjectionResource([values[0]!, values[1]!, values[2]!, values[3]!]), id: identify('projection') };
      return assemble({ projectionResources: [pair] }, (['inputs', 'explanation'] as const).map(view => ({
        ...frame(view), type: 'projectionObject', resource: pair.id, view
      })));
    }
    case 'composition': {
      const pair = { ...createCompositionResource([values[0]!, values[1]!, values[2]!, values[3]!,
        values[4]!, values[5]!, values[6]!, values[7]!]), id: identify('composition') };
      return assemble({ compositionResources: [pair] }, (['inputs', 'explanation'] as const).map(view => ({
        ...frame(view), type: 'compositionObject', resource: pair.id, view
      })));
    }
    case 'quadratic':
    case 'derivative':
    case 'tangent': {
      let source = createQuadraticResource(identify('quadratic'));
      for (const [i, key] of (['a', 'b', 'c'] as const).entries()) source = editCoefficient(source, key, values[i]!);
      const resources = [checked(source)];
      if (kind !== 'quadratic') {
        const dependent = deriveMathResource(source, kind, identify(kind));
        resources.push(checked(dependent.kind === 'tangent' ? editTangent(dependent, values[3]!) : dependent));
      }
      return assemble({ mathematics: { schemaVersion: 1, resources } }, resources.flatMap(r =>
        (['equation', 'graph'] as const).map((view): Cell => ({
          ...frame(r.kind + '.' + view), type: 'mathObject', resource: r.id, view, viewport: defaultMathViewport
        }))));
    }
  }
}
