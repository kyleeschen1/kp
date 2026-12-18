import { mathDocument, prepareMathNotebook, type MathNotebookKind } from './math-document.ts';
import { openFractionDraft } from './storage.ts';
import { CommandRegistry } from '../editor-commands/registry.ts';
import type { UUID } from '../notebook/model.ts';

/** Restore a portable snapshot only into an absent or identical record. A file
 * picker is never authority to overwrite a different saved notebook silently. */
export async function restoreMathNotebook(kind: MathNotebookKind, raw: unknown, defaultNotebook: UUID,
  open: (...args: Parameters<typeof openFractionDraft>) => Promise<Pick<Awaited<ReturnType<typeof openFractionDraft>>, 'read' | 'close'>> = openFractionDraft) {
  const { notebook } = prepareMathNotebook(kind, raw);
  const address = mathDocument(kind, defaultNotebook, notebook.id);
  const store = await open(notebook, address.database, null);
  try {
    const saved = await store.read();
    if (JSON.stringify(saved.draft) !== JSON.stringify(notebook)) throw new Error('This notebook already has different saved content. Its data was retained; open it to reconcile instead of overwriting.');
  } finally { store.close(); }
  return address.href;
}
export function mountMathImport(host: HTMLElement, registry: CommandRegistry, kind: MathNotebookKind,
  defaultNotebook: UUID, requireSaved: () => Promise<void>, report: (text: string) => void) {
  let disposed = false, busy = false;
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json'; input.hidden = true;
  input.setAttribute('aria-label', `Import ${kind} notebook JSON`); host.append(input);
  input.onchange = () => { void (async () => {
    const file = input.files?.[0]; input.value = '';
    if (!file || disposed || busy) return;
    busy = true;
    try {
      if (file.size > 5_000_000) throw new Error('Choose a notebook no larger than 5 MB.');
      const contents = await file.text(); if (disposed) return;
      await requireSaved(); if (disposed) return;
      const url = await restoreMathNotebook(kind, JSON.parse(contents), defaultNotebook);
      // The author can still edit while IndexedDB is opening.
      if (!disposed) await requireSaved();
      if (!disposed) location.assign(url);
    } finally { busy = false; }
  })().catch(error => { if (!disposed) report(String(error)); }); };
  const command = registry.add({ id: `notebook.import-${kind}`, title: `Open exported ${kind} notebook JSON`, category: 'Notebook', scope: 'notebook',
    keywords: ['import', 'restore', 'backup'], run: () => { if (!busy && !disposed) input.click(); } });
  return { dispose() { disposed = true; input.onchange = null; command.dispose(); input.remove(); } };
}
