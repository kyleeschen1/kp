import { pathToFileURL } from 'node:url';
import { newId } from '../src/notebook/model.ts';
import {
  createQuadraticResource, editCoefficient, deriveMathResource, editTangent, mathDraftError,
  defaultMathViewport, type MathResource
} from '../src/notebook/math-model.ts';
import { createCompositionResource } from '../src/composition-explanation/resource.ts';
import { createProjectionResource } from '../src/projection-explanation/resource.ts';
import { createInsertedMatrix } from '../src/fraction-notebook/matrix-source.ts';
import { FractionNotebookGap, readNotebook, proseText, type Cell, type FractionNotebook } from '../src/fraction-notebook/model.ts';

// A short authoring command creates an ordinary document. The arguments are
// never persisted as another schema, and no equation or result is copied here.
import { notebookExample } from './find-math.ts';
import { examples, type ExampleKind } from './notebook-examples.ts';
export type { ExampleKind } from './notebook-examples.ts';

function prose(text: string): Cell {
  if (!text.trim()) throw new FractionNotebookGap('Provide both an opening question and a return prompt.');
  return { type: 'block', id: newId(), metadata: {}, kind: 'paragraph', title: null, content: [proseText(text)],
    children: [], layout: 'flow', folded: false };
}
function checked(resource: MathResource) {
  const problem = mathDraftError(resource);
  if (problem) throw new FractionNotebookGap(problem);
  return resource;
}

export function authorNotebook(kind: ExampleKind, values: readonly string[], question: string, revisit: string): FractionNotebook {
  if (!Object.hasOwn(examples, kind)) throw new FractionNotebookGap('Choose a registered example.');
  const fields = examples[kind].fields;
  if (values.length !== fields.split(',').length || values.some(v => typeof v !== 'string' || !v.trim()))
    throw new FractionNotebookGap(`Provide ${fields} for ${kind}.`);
  const frame = () => ({ id: newId(), metadata: {}, folded: false });
  function assemble(resources: Omit<FractionNotebook, 'id' | 'schemaVersion' | 'revision' | 'cells'>, cells: Cell[]) {
    return readNotebook({ schemaVersion: 3, id: newId(), revision: 0, ...resources, cells: [prose(question), ...cells, prose(revisit)] });
  }
  switch (kind) {
    case 'matrix': {
      const row = createInsertedMatrix({ a00: values[0]!, a01: values[1]!, a10: values[2]!, a11: values[3]!,
        x: values[4]!, y: values[5]! }, ['equation', 'graph', 'columns']);
      return assemble({ matrixResources: [row] }, row.occurrences.map(o => ({
        ...frame(), type: 'matrixObject', resource: row.id, occurrence: o.id
      })));
    }
    case 'projection': {
      const pair = createProjectionResource([values[0]!, values[1]!, values[2]!, values[3]!]);
      return assemble({ projectionResources: [pair] }, (['inputs', 'explanation'] as const).map(view => ({
        ...frame(), type: 'projectionObject', resource: pair.id, view
      })));
    }
    case 'composition': {
      const pair = createCompositionResource([values[0]!, values[1]!, values[2]!, values[3]!,
        values[4]!, values[5]!, values[6]!, values[7]!]);
      return assemble({ compositionResources: [pair] }, (['inputs', 'explanation'] as const).map(view => ({
        ...frame(), type: 'compositionObject', resource: pair.id, view
      })));
    }
    case 'quadratic':
    case 'derivative':
    case 'tangent': {
      let source = createQuadraticResource();
      for (const [i, key] of (['a', 'b', 'c'] as const).entries()) source = editCoefficient(source, key, values[i]!);
      const resources = [checked(source)];
      if (kind !== 'quadratic') {
        const dependent = deriveMathResource(source, kind);
        resources.push(checked(dependent.kind === 'tangent' ? editTangent(dependent, values[3]!) : dependent));
      }
      return assemble({ mathematics: { schemaVersion: 1, resources } }, resources.flatMap(r =>
        (['equation', 'graph'] as const).map((view): Cell => ({
          ...frame(), type: 'mathObject', resource: r.id, view, viewport: defaultMathViewport
        }))));
    }
  }
}

function isExampleKind(name: string): name is ExampleKind { return Object.hasOwn(examples, name); }
export function parseNotebookArgs(args: readonly string[]) {
  if (args[0] === '--example') {
    const route = args.length === 2 && args[1] ? notebookExample(args[1]) : undefined;
    if (!route) throw new FractionNotebookGap('Supply one exact mathematical library ID.');
    if (route.kind === 'reference-only') throw new FractionNotebookGap(route.reason);
    return parseNotebookArgs(route.args);
  }
  const [kind, values, question, revisit] = args;
  if (args.length !== 4 || !kind || !isExampleKind(kind) || !values || !question || !revisit)
    throw new FractionNotebookGap('Use <example> <comma-separated values> <question> <return prompt>.\n' +
      Object.entries(examples).map(([name, example]) => name + ' ' + example.fields).join('\n'));
  return authorNotebook(kind, values.split(',').map(s => s.trim()), question, revisit);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try { process.stdout.write(JSON.stringify(parseNotebookArgs(process.argv.slice(2)), null, 2) + '\n'); }
  catch (error) { console.error(error instanceof Error ? error.message : String(error)); process.exitCode = 1; }
}
