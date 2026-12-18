import { matchRows } from '../editor-rows/matching.ts';
import type { Row } from '../editor-rows/model.ts';
import { topicTerms } from '../math-discovery/query.ts';
import { matrixFields, vectorFields } from '../math-resources/data-api.ts';
import { coefficientLimit, tangentLimit } from '../math/authoring/quadratic-contract.ts';
import { examples } from './notebook-examples.ts';
import type { Reading } from './journey-compose.ts';
import { JourneyGap } from './journey-address.ts';
import { preparePublication } from './journey-transfer.ts';

function slots({ evidence: c, notebook: d }: Reading) {
  if (c.type === 'matrixObject') {
    const doc = d.matrixResources!.find(row => row.id === c.resource)!;
    const values = { ...doc.matrix.draft, ...doc.vector.draft };
    return [...matrixFields, ...vectorFields].map(field =>
      ({ field, value: values[field], limit: 10, format: 'decimal', proposal: true }));
  }
  if (c.type === 'mathObject') {
    const rows = d.mathematics!.resources;
    const target = rows.find(r => r.id === c.resource)!;
    const source = target.kind === 'quadratic' ? target : rows.find(r => r.id === target.source);
    if (source?.kind !== 'quadratic') throw new Error('Missing quadratic.');
    const fields = Object.entries(source.draft).map(([field, value]) =>
      ({ field, value, limit: coefficientLimit, format: 'decimal', proposal: false }));
    if (target.kind === 'tangent') fields.push({ field: 'at', value: target.draftAt, limit: tangentLimit, format: 'decimal', proposal: false });
    return fields;
  }
  const projection = c.type === 'projectionObject';
  const fields = (projection ? examples.projection : examples.composition).fields.split(',');
  const rows = projection ? d.projectionResources : d.compositionResources;
  return rows!.find(r => r.id === c.resource)!.admitted.map((value, i) =>
    ({ field: fields[i]!, value, limit: projection ? 1000 : 5, format: 'integer', proposal: false }));
}

function example(guide: string, reading: Reading) {
  const { passage: p, question, answer } = reading;
  return { guide, id: p.id, question, reasoning: answer, purpose: p.purpose, assumptions: p.assumptions,
    needs: p.needs, teaches: p.teaches, ...(p.continues && { continues: p.continues }), ...(p.detour && { detour: p.detour }),
    at: p.at, slots: slots(reading), constraints: 'Each limit is inclusive in both directions. A reviewed proposal changes one matrix or vector field. Recheck the premise after every edit.',
    command: 'npm run --silent author:journey -- ' + guide + ' --notebook ' + p.id };
}

type Example = ReturnType<typeof example>;

// Search only deliberately published material. Do not index chat, practice
// records or other cells in the author's workspace. No players are created.
export function exampleIndex(sources: readonly unknown[]) {
  const rows: Row<Example>[] = [];
  const addresses = new Map<string, { passage: Reading['passage']; row: Row<Example> }>();
  for (const source of sources) {
    const { edition: { journey: { guide } }, route } = preparePublication(source);
    for (const main of route) for (const r of main.detour ? [main, main.detour] : [main]) {
      const id = guide.id + '/' + r.passage.id;
      const prior = addresses.get(id);
      if (prior) {
        // A shared detour has one address. Distinct pins or premises at that
        // address would make the answer depend on indexing order.
        if (JSON.stringify(prior.passage) !== JSON.stringify(r.passage))
          throw new JourneyGap('source-conflict', 'Choose one reviewed version of ' + id + ' before searching.');
        continue;
      }
      const card = example(guide.id, r);
      const topics = [r.passage.purpose, card.teaches, card.id, card.at.member, card.at.view, card.assumptions];
      if (r === route[0]) topics.push(guide.title, guide.id);
      // An existing starter's question is a useful alias only when its
      // operand slots and actual values agree with this piece of evidence.
      const starter = examples[r.evidence.type === 'matrixObject' ? 'matrix' : r.evidence.type === 'projectionObject'
        ? 'projection' : r.evidence.type === 'compositionObject' ? 'composition' : card.at.member === 'derivative'
          ? 'derivative' : card.at.member === 'tangent' ? 'tangent' : 'quadratic'];
      if (starter.fields === card.slots.map(s => s.field).join(',') && starter.values === card.slots.map(s => s.value).join(','))
        topics.push(starter.question);
      const row: Row<Example> = { id, resource: card, actions: ['inspect'], facets: { guide: [guide.id], view: [card.at.view] }, fields: {
        title: { text: card.question, display: 'primary', search: 'literal' },
        terms: { text: topics.join(' '), display: 'secondary', search: 'literal' },
        evidence: { text: card.reasoning, display: 'hidden', search: 'literal' }
      } };
      addresses.set(id, { passage: r.passage, row });
      rows.push(row);
    }
  }
  return {
    count: rows.length,
    find(query: string) {
      const key = query.trim();
      const exact = addresses.get(key)?.row;
      if (!exact && /^[a-z][a-z0-9-]*\/\S*$/i.test(key))
        return { kind: 'gap', repair: 'Check the exact guide/passage key or use a question to search by topic.' } as const;
      const words = topicTerms(query);
      const match = exact ?? (words.length && words.length <= 32 ? matchRows(rows, words.join(' '))[0]?.row : undefined);
      if (match) return { kind: 'example', example: match.resource } as const;
      return { kind: 'gap', repair: 'Try a passage key such as inverse/cancellation, fewer topic words, or find:math for a reference.' } as const;
    }
  };
}
