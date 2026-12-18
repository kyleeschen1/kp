import { closeHistory } from 'prosemirror-history';
import { NodeSelection, type Transaction } from 'prosemirror-state';
import type { EditorView } from 'prosemirror-view';
import { available, target, unavailable, type CommandHandle, type CommandRegistry } from '../editor-commands/registry.ts';
import { openLocalPublications } from '../notebook/local-publications.ts';
import { newId, type UUID } from '../notebook/model.ts';
import { defaultMathViewport, mathDraftError, type NotebookMathematics } from '../notebook/math-model.ts';
import { notebookLimits } from './model.ts';
import { selectedObject } from './inspector.ts';
import { mathematicsIn, schema } from './schema.ts';
import { derivePublished, publishQuadratic, readQuadratics, refreshDerivatives, setDerivativeMode,
  type QuadraticPublication } from './quadratic-reuse-data.ts';

export function writeDerivatives(editor: Pick<EditorView, 'state' | 'dispatch'>, next: NotebookMathematics,
  inserted?: UUID) {
  const transaction: Transaction = closeHistory(editor.state.tr).setNodeAttribute(0, 'value', next);
  if (inserted) {
    if (transaction.doc.childCount - 1 >= notebookLimits.cells) throw new Error('Make room for the derivative in this notebook.');
    const pos = transaction.doc.content.size;
    transaction.insert(pos, schema.node('mathObject', { id: newId(), resource: inserted, metadata: {},
      view: 'equation', folded: false, viewport: defaultMathViewport }));
    transaction.setSelection(NodeSelection.create(transaction.doc, pos)).scrollIntoView();
  }
  editor.dispatch(transaction);
  editor.dispatch(closeHistory(editor.state.tr));
}

export async function mountQuadraticReuse(editor: EditorView, owner: UUID, registry: CommandRegistry,
  saved: () => Promise<void>, report: (message: string) => void, signal: AbortSignal) {
  const store = await openLocalPublications('kp-quadratic-publications-v1', readQuadratics);
  if (signal.aborted) { store.close(); return; }
  const handles: CommandHandle[] = [], sources = new Map<UUID, CommandHandle>();
  let rows: readonly QuadraticPublication[] = [], generation = 0;
  const math = () => mathematicsIn(editor.state.doc);
  const common = { scope: 'notebook', category: 'Mathematics', keywords: ['quadratic', 'derive', 'publication', 'source'] } as const;
  function selected() {
    const selected = selectedObject(editor.state)?.node;
    const value = selected?.type.name === 'mathObject' ? math().resources.find(r => r.id === selected.attrs['resource']) : undefined;
    return target({ doc: editor.state.doc, value, version: rows.find(row => row.source.id === value?.id)?.revision ?? null });
  }
  for (const action of ['publish', 'withdraw'] as const) {
    const withdraw = action === 'withdraw';
    handles.push(registry.targeted({ ...common, id: 'math.' + action + '-quadratic',
      title: withdraw ? 'Withdraw this local quadratic' : 'Publish this quadratic locally', target: selected,
      state: ({ value, doc, version }) => {
        if (doc !== editor.state.doc) return unavailable('Reopen commands for the current source.');
        if (value?.kind !== 'quadratic') return unavailable('Select a quadratic.');
        if (withdraw && !version) return unavailable('Publish this quadratic first.');
        return mathDraftError(value) && !withdraw ? unavailable('Finish editing this source.') : available();
      },
      async run({ value, doc, version }) {
        if (value?.kind !== 'quadratic') return;
        await saved();
        await store.change(current => {
          if (signal.aborted || doc !== editor.state.doc) throw new Error('Reopen commands for the saved revision.');
          return publishQuadratic(current, owner, value, version, withdraw);
        });
        if (!signal.aborted) report(withdraw ? 'Withdrawn. Readers retain their saved mathematics.' : 'Quadratic published on this device.');
      }
    }));
  }
  handles.push(registry.targeted({ ...common, id: 'math.derivative-mode', title: 'Pin or follow this derivative source',
    target: selected, state: ({ doc, value }) => doc === editor.state.doc && value?.kind === 'derivative' && value.binding
      ? available(value.binding.mode === 'pinned') : unavailable('Select a linked derivative.'),
    run({ value }) {
      if (value?.kind !== 'derivative' || !value.binding) return;
      const mode = value.binding.mode === 'live' ? 'pinned' : 'live';
      const changed = setDerivativeMode(math(), value.id, mode);
      if (mode === 'pinned') writeDerivatives(editor, changed);
      else {
        const result = refreshDerivatives(changed, rows, new Set([value.id]));
        if (result.issues.some(i => i.derivative === value.id)) throw new Error('Source unavailable. The current pin was retained.');
        writeDerivatives(editor, result.mathematics);
      }
    }
  }));
  function addSource(row: QuadraticPublication) {
    const { source } = row;
    return registry.targeted({ ...common, id: 'math.derive-published.' + source.id,
      title: 'Derive from published quadratic ' + source.name + ' · ' + source.id.slice(0, 8) + ' · revision ' + row.revision,
      target: () => target(editor.state.doc),
      state: doc => doc === editor.state.doc ? available() : unavailable('Reopen commands for the current notebook.'),
      run() {
        const result = derivePublished(owner, math(), row, 'live');
        writeDerivatives(editor, result.mathematics, result.derivative.id);
      }
    });
  }
  async function refresh(force = false) {
    const ticket = ++generation, next = await store.read();
    if (signal.aborted || ticket !== generation) return;
    // Focus changes alone must not reapply an update the author just undid.
    if (!force && JSON.stringify(rows) === JSON.stringify(next)) return;
    for (const row of next) {
      if (row.owner === owner || (rows.find(r => r.source.id === row.source.id)?.revision === row.revision)) continue;
      sources.get(row.source.id)?.dispose(); sources.delete(row.source.id);
      if (!row.withdrawn) sources.set(row.source.id, addSource(row));
    }
    const current = math(), affected = new Set<UUID>();
    for (const r of current.resources) if (r.kind === 'derivative' && r.binding) {
      const id = r.binding.source;
      if (rows.find(old => old.source.id === id)?.revision !== next.find(fresh => fresh.source.id === id)?.revision)
        affected.add(r.id);
    }
    rows = next;
    const result = refreshDerivatives(current, rows, force ? undefined : affected);
    if (result.changed.length) writeDerivatives(editor, result.mathematics);
    if (result.issues.length) report('Keeping the last derivative. Check its source · ' + result.issues.map(i => i.reason).join(', '));
    registry.notify();
  }
  handles.push(registry.add({ ...common, id: 'math.refresh-derivatives', title: 'Refresh live derivatives', run: () => refresh(true) }));
  const notice = () => { void refresh().catch(error => { if (!signal.aborted) report(String(error)); }); };
  const release = store.subscribe(notice);
  function close() {
    generation++; release(); store.close(); window.removeEventListener('focus', notice);
    handles.forEach(h => h.dispose()); sources.forEach(h => h.dispose());
    signal.removeEventListener('abort', close);
  }
  signal.addEventListener('abort', close, { once: true }); window.addEventListener('focus', notice);
  try { await refresh(true); } catch (error) { close(); throw error; }
}
