import type { EditorView } from 'prosemirror-view';
import { available, unavailable, type CommandRegistry } from '../editor-commands/registry.ts';
import { captureMatrixInsertion, matrixInsertionTransaction, defaultMatrixInputs, type MatrixInputs, type MatrixInsertView } from './matrix-insertion.ts';
import './math-library.css';

export function mountMatrixInsertion(host: HTMLElement, editor: EditorView, registry: CommandRegistry, report: (message: string) => void) {
  const dialog = document.createElement('dialog'); dialog.className = 'fn-math-library-dialog'; dialog.setAttribute('aria-label', 'Insert matrix and vector');
  const form = document.createElement('form'), title = document.createElement('h2'); title.textContent = 'Matrix × vector';
  const hint = document.createElement('p'); hint.textContent = 'Choose the numbers and the views. Each view will share this new source.';
  const values = document.createElement('div'); values.className = 'fn-matrix-insertion-values';
  const inputs = new Map<keyof MatrixInputs, HTMLInputElement>();
  for (const [legendText, fields] of [
    ['Matrix', [['a00', 'A11'], ['a01', 'A12'], ['a10', 'A21'], ['a11', 'A22']]],
    ['Vector', [['x', 'v1'], ['y', 'v2']]]
  ] as const) {
    const fieldset = document.createElement('fieldset'), legend = document.createElement('legend'); legend.textContent = legendText;
    const grid = document.createElement('div'); grid.className = legendText === 'Matrix' ? 'fn-insertion-matrix' : 'fn-insertion-vector';
    for (const [key, name] of fields) {
      const label = document.createElement('label'), input = document.createElement('input'); label.textContent = name;
      input.type = 'text'; input.inputMode = 'decimal'; input.maxLength = 32; input.required = true; input.value = defaultMatrixInputs[key];
      label.append(input); grid.append(label); inputs.set(key, input);
    }
    fieldset.append(legend, grid); values.append(fieldset);
  }
  const limits = document.createElement('p'); limits.textContent = 'Finite decimal values from −10 to 10.'; limits.className = 'fn-library-detail';
  const views = document.createElement('fieldset'), legend = document.createElement('legend'); legend.textContent = 'Views'; views.append(legend);
  const choices = new Map<MatrixInsertView, HTMLInputElement>();
  for (const [kind, text] of [['equation', 'Inputs and equation'], ['graph', 'Graph'], ['columns', 'Column explanation']] as const) {
    const label = document.createElement('label'), input = document.createElement('input'); input.type = 'checkbox'; input.checked = kind !== 'columns'; input.disabled = kind === 'equation';
    label.append(input, ` ${text}`); views.append(label); choices.set(kind, input);
  }
  const message = document.createElement('p'); message.setAttribute('role', 'status');
  const actions = document.createElement('div'); actions.className = 'fn-library-actions';
  const submit = document.createElement('button'); submit.type = 'submit'; submit.textContent = 'Insert';
  const cancel = document.createElement('button'); cancel.type = 'button'; cancel.textContent = 'Cancel'; cancel.onclick = () => dialog.close();
  actions.append(submit, cancel); form.append(title, hint, values, limits, views, message, actions); dialog.append(form); host.append(dialog);
  let captured: ReturnType<typeof captureMatrixInsertion> | undefined, disposed = false;
  dialog.addEventListener('close', () => {
    // A queued close from an earlier opening must not retire a new capture.
    if (!dialog.open && !disposed) { captured = undefined; editor.focus(); }
  });
  const open = () => {
    if (disposed) throw new Error('Insertion has closed.');
    captured = captureMatrixInsertion(editor.state); message.textContent = ''; dialog.showModal(); inputs.get('a00')?.focus();
  };
  form.onsubmit = event => {
    event.preventDefault(); if (!captured || disposed) return;
    const get = (key: keyof MatrixInputs) => inputs.get(key)!.value;
    try {
      const values: MatrixInputs = { a00: get('a00'), a01: get('a01'), a10: get('a10'), a11: get('a11'), x: get('x'), y: get('y') };
      const views = [...choices].filter(([, input]) => input.checked).map(([kind]) => kind);
      const transaction = matrixInsertionTransaction(editor.state, captured, values, views);
      editor.dispatch(transaction);
      if (editor.state.doc !== transaction.doc) throw new Error('The notebook rejected the insertion; no object was added.');
      captured = undefined; dialog.close(); editor.focus(); report('Inserted an independent matrix source with linked views.');
    } catch (error) { message.textContent = error instanceof Error ? error.message : String(error); }
  };
  const handle = registry.add({ id: 'matrix.insert', title: 'Insert matrix and vector', category: 'Mathematics', scope: 'notebook',
    keywords: ['create', 'new', 'guided', 'slots'], state: () => disposed ? unavailable('Insertion has closed') : available(), run: open });
  return { open, dispose() { if (disposed) return; disposed = true; captured = undefined; handle.dispose(); dialog.remove(); } };
}
