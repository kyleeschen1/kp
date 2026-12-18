import { closeHistory } from 'prosemirror-history';
import type { EditorState, Transaction } from 'prosemirror-state';
import { available, unavailable, target, type CommandRegistry } from '../editor-commands/registry.ts';
import { matrixFields, vectorFields, parseResourceNumber, type ResourceEdit } from '../math-resources/data-api.ts';
import { exact, object, text } from './json.ts';
import { JourneyGap, resolveMember } from './journey-address.ts';
import { reviewRevisions } from './journey-revision.ts';
import { matrixValueEdit } from './matrix-change.ts';
import { fromProse, toProse } from './schema.ts';
import type { FractionNotebook } from './model.ts';

function numberEdit(field: unknown, value: unknown): ResourceEdit {
  const decimal = text(value, 32);
  const matrix = matrixFields.find(k => k === field);
  const vector = vectorFields.find(k => k === field);
  if (parseResourceNumber(decimal) === undefined || (!matrix && !vector))
    throw new JourneyGap('invalid-draft', 'Propose one matrix entry or input coordinate between −10 and 10.');
  return matrix ? { kind: 'matrix', field: matrix, text: decimal } : { kind: 'vector', field: vector!, text: decimal };
}

interface EditorPort {
  state(): EditorState;
  notebook(): FractionNotebook;
  dispatch(tr: Transaction): void;
}

// This transport accepts a data-only suggestion. The caller, not the model,
// selects the guide, passage, editor and command scope.
export function previewNumber(guide: unknown, passage: string, raw: unknown, editor: EditorPort, registry: CommandRegistry) {
  const request = object(raw);
  exact(request, ['at', 'field', 'value']);
  const source = reviewRevisions(guide);
  const reading = source.reading(passage);
  if (reading?.evidence.type !== 'matrixObject')
    throw new JourneyGap('unsupported-member', 'Choose the matrix notebook for this numeric edit.');
  const at = resolveMember(reading.notebook, request['at']);
  if (at.nodeId !== reading.passage.at.nodeId || at.member !== reading.passage.at.member)
    throw new JourneyGap('changed-target', 'The supplied field must belong to the selected passage.');
  const edit = numberEdit(request['field'], request['value']);
  const current = editor.notebook();
  resolveMember(current, at);
  const captured = editor.state().doc;
  if (!captured.eq(toProse(current))) throw new JourneyGap('stale-source', 'Wait for the current edit to finish.');
  const d = reading.notebook.matrixResources!.find(r => r.id === at.resource)!;
  const before = edit.kind === 'matrix' ? d.matrix.draft[edit.field] : d.vector.draft[edit.field];
  if (Number(before) === Number(edit.text))
    throw new JourneyGap('invalid-draft', 'Propose a different value.');
  const transaction = () => matrixValueEdit(editor.state(), reading.notebook.matrixResources!,
    reading.notebook.matrixBindings ?? [], at.resource, edit);
  const candidate = fromProse(transaction().doc, reading.notebook);
  const effects = source.compare(candidate);
  let open = true;
  const readiness = () => {
    if (!open) return unavailable('This proposal has closed.');
    if (editor.state().doc !== captured) return unavailable('The notebook changed. Request a new preview.');
    try { resolveMember(editor.notebook(), at); }
    catch { return unavailable('This source has changed. Compare the current revision first.'); }
    return available();
  };
  // Accept always reconstructs the bounded transaction. A mutated preview
  // object, rejected command or superseded edit has no write authority.
  const command = registry.targeted({
    id: 'matrix.accept-number', title: 'Apply reviewed number', category: 'Mathematics', scope: 'notebook',
    target: () => target(at), state: readiness,
    run() {
      if (!readiness().enabled) throw new JourneyGap('stale-source', 'Reopen the latest notebook.');
      const tr = closeHistory(transaction());
      const expected = tr.doc;
      open = false;
      try { editor.dispatch(tr); } finally { command.dispose(); }
      if (!editor.state().doc.eq(expected)) throw new JourneyGap('invalid-draft', 'The notebook refused the proposed edit.');
      editor.dispatch(closeHistory(editor.state().tr));
    }
  });
  return { candidate, effects, before, after: edit.text, accept: command.prepare(), reject() { open = false; command.dispose(); } };
}
