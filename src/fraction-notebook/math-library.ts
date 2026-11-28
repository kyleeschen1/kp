import { mathLibraryRows, type MathLibraryEntry } from '../math-discovery/library.ts';
import { mountRowPicker } from '../interaction/row-picker.ts';
import type { CommandRegistry } from '../editor-commands/registry.ts';
import './math-library.css';

export function mountMathLibrary(host: HTMLElement, registry: CommandRegistry, options: {
  readonly insertMatrix?: () => void; readonly report: (message: string) => void;
}) {
  const dialog = document.createElement('dialog'); dialog.className = 'fn-math-library-dialog'; dialog.setAttribute('aria-label', 'Mathematical library details'); host.append(dialog);
  let disposed = false;
  const details = (entry: MathLibraryEntry) => {
    const title = document.createElement('h2'); title.textContent = entry.title;
    const description = document.createElement('p'); description.textContent = entry.description;
    const requirements = document.createElement('p'); requirements.textContent = `Requires: ${entry.requirements.join(' · ')}`;
    const support = document.createElement('p'); support.className = 'fn-library-detail';
    support.textContent = entry.kind === 'capability'
      ? `Existing command: ${entry.id}. Open its notebook, select a supported object, then use “Discover mathematical capabilities”.`
      : 'Accepted explanation · opens separately so your notebook and position stay here.';
    const actions = document.createElement('div'); actions.className = 'fn-library-actions';
    const link = document.createElement('a'); link.href = entry.href; link.target = '_blank'; link.rel = 'noopener'; link.textContent = entry.kind === 'reference' ? 'Open explanation ↗' : 'Open supported notebook ↗';
    const source = document.createElement('a'); source.href = `/${entry.source}`; source.target = '_blank'; source.rel = 'noopener'; source.textContent = 'Source ↗'; source.title = entry.source;
    actions.append(link, source);
    if (entry.family === 'matrix-vector' && options.insertMatrix) {
      const create = document.createElement('button'); create.textContent = 'Create matrix here'; create.type = 'button';
      create.onclick = () => { dialog.close(); options.insertMatrix?.(); }; actions.append(create);
    }
    const close = document.createElement('button'); close.type = 'button'; close.textContent = 'Close'; close.onclick = () => dialog.close(); actions.append(close);
    dialog.replaceChildren(title, description, requirements, support, actions); dialog.showModal();
  };
  const rows = mathLibraryRows();
  const picker = mountRowPicker(host, { id: 'kp-math-library', label: 'Mathematical library', maxVisible: 5, rows: () => rows,
    facets: [
      { id: 'kind', label: 'Kind', values: [{ id: 'reference', label: 'Explanations', key: 'r' }, { id: 'capability', label: 'Capabilities', key: 'c' }] },
      { id: 'family', label: 'Objects', values: [...new Set(rows.map(row => row.resource.family))].map((id, index) => ({ id, label: id, key: String(index + 1) })) }
    ], report: options.report,
    execute(row) { if (disposed) return { ok: false, reason: 'The library has closed.' }; details(row.resource); return { ok: true }; }
  });
  const command = registry.add({ id: 'math.library', title: 'Search mathematical library', category: 'Mathematics', scope: 'workspace',
    keywords: ['reference', 'question', 'object', 'property', 'representation', 'find'], run: () => picker.open() });
  return { dispose() { if (disposed) return; disposed = true; command.dispose(); picker.dispose(); dialog.remove(); } };
}
