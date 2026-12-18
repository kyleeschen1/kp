import { mathDocument, prepareMathNotebook, type MathNotebookKind } from './math-document.ts';
import { openFractionDraft } from './storage.ts';
import type { CommandRegistry } from '../editor-commands/registry.ts';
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

export async function importMathFile(file: Pick<File, 'size' | 'text'>, signal: AbortSignal, steps: {
  requireSaved(): Promise<void>;
  restore(raw: unknown): Promise<string>;
  navigate(url: string): void;
}) {
  if (signal.aborted) return;
  if (file.size > 5_000_000) throw new Error('Choose a notebook no larger than 5 MB.');
  const contents = await file.text();
  if (signal.aborted) return;
  await steps.requireSaved();
  if (signal.aborted) return;
  const url = await steps.restore(JSON.parse(contents));
  // The author can still edit while IndexedDB is opening.
  if (signal.aborted) return;
  await steps.requireSaved();
  if (!signal.aborted) steps.navigate(url);
}

export function mountMathImport(host: HTMLElement, registry: CommandRegistry, kind: MathNotebookKind,
  defaultNotebook: UUID, requireSaved: () => Promise<void>, report: (text: string) => void) {
  let disposed = false, pending: AbortController | undefined;
  // Even a page kept in the back-forward cache has lost permission to
  // navigate on behalf of an old file selection.
  const cancel = () => { pending?.abort(); pending = undefined; };
  window.addEventListener('pagehide', cancel);
  const input = document.createElement('input'); input.type = 'file'; input.accept = '.json,application/json'; input.hidden = true;
  input.setAttribute('aria-label', `Import ${kind} notebook JSON`); host.append(input);
  input.onchange = () => {
    const file = input.files?.[0]; input.value = '';
    if (!file || disposed || pending) return;
    const controller = new AbortController();
    pending = controller;
    void importMathFile(file, controller.signal, {
      requireSaved, async restore(raw) {
        if (kind === 'matrix' && raw && typeof raw === 'object' && 'format' in raw && raw.format === 'kp.pinned-journey.v1') {
          const { installPinned } = await import('./journey-store.ts');
          return installPinned(raw, controller.signal);
        }
        return restoreMathNotebook(kind, raw, defaultNotebook);
      },
      navigate: url => location.assign(url)
    }).catch(error => { if (!controller.signal.aborted) report(String(error)); })
      .finally(() => { if (pending === controller) pending = undefined; });
  };
  const command = registry.add({ id: `notebook.import-${kind}`, title: `Open exported ${kind} notebook JSON`, category: 'Notebook', scope: 'notebook',
    keywords: ['import', 'restore', 'backup'], run: () => { if (!pending && !disposed) input.click(); } });
  return { dispose() { disposed = true; cancel(); window.removeEventListener('pagehide', cancel); input.onchange = null; command.dispose(); input.remove(); } };
}
