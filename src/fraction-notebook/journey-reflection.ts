import type { Reading } from './journey-compose.ts';
import { noteLimit, parts, privateLook, type ColumnFocus, type Support } from './journey-return.ts';

export function element<K extends keyof HTMLElementTagNameMap>(tag: K, copy = '') {
  const node = document.createElement(tag);
  node.textContent = copy;
  return node;
}

export function disclosure(label: string, ...contents: HTMLElement[]) {
  const details = element('details');
  details.append(element('summary', label), ...contents);
  return details;
}

const partLabels: Record<ColumnFocus, string> = {
  'column.0': 'First column', 'column.1': 'Second column', input: 'Input', result: 'Output'
};
const helpLabels: Record<Support, string> = { hint: 'Hint', reasoning: 'Reasoning', algebra: 'Algebra' };

export function reflection(guide: string, reading: Reading) {
  const note = privateLook(guide, reading, () => localStorage);
  const form = element('div'); form.className = 'fn-journey-note';
  const status = element('small'), helps = element('small');
  status.setAttribute('role', 'status');
  const label = element('label', 'Where are you looking?');
  const target = element('select');
  for (const name of parts) {
    const option = element('option', partLabels[name]); option.value = name; target.append(option);
  }
  label.append(target); form.append(label);
  const field = (name: 'prediction' | 'uncertainty' | 'revisionQuestion', title: string) => {
    const label = element('label', title);
    const input = element('textarea'); input.rows = 2; input.maxLength = noteLimit;
    label.append(input); form.append(label);
    input.oninput = () => {
      note.record({ type: 'write', field: name, value: input.value });
      showStatus();
    };
    return input;
  };
  const prediction = field('prediction', 'What do you expect?');
  const uncertainty = field('uncertainty', 'What are you unsure about?');
  const keep = element('button', 'Keep this first thought');
  form.append(keep);
  const revision = field('revisionQuestion', 'What would you ask now?');
  const clear = element('button', 'Clear my note'), confirm = element('button', 'Delete from this browser');
  const cancel = element('button', 'Cancel');
  const buttons = element('div'); buttons.append(clear, confirm, cancel); form.append(status, helps, buttons);
  const container = disclosure('Keep a prediction or question', form);
  const summary = container.querySelector('summary')!;

  function showStatus() {
    const { state, warning } = note.current();
    // Keep this line present from the first look. Recording a detour must
    // not move the paragraph the reader is about to return to.
    helps.textContent = 'Opened here · ' + (state.assistance.map(s => helpLabels[s]).join(', ') || 'None yet');
    const message = warning || 'Private to this browser. Both questions are optional.';
    if (message !== status.textContent) status.textContent = message;
    keep.disabled = !state.prediction.trim() && !state.uncertainty.trim();
    summary.textContent = state.kept ? 'Your first thought and follow-up' : 'Keep a prediction or question';
  }
  function refresh() {
    const { state } = note.current();
    target.value = state.target.member;
    prediction.value = state.prediction;
    uncertainty.value = state.uncertainty;
    revision.value = state.revisionQuestion;
    prediction.readOnly = uncertainty.readOnly = target.disabled = keep.hidden = state.kept;
    confirm.hidden = cancel.hidden = true; clear.hidden = false;
    showStatus();
  }
  keep.onclick = () => { note.record({ type: 'keep' }); refresh(); revision.focus(); };
  target.onchange = () => {
    const member = parts.find(m => m === target.value);
    if (member) note.record({ type: 'point', member });
    showStatus();
  };
  clear.onclick = () => { clear.hidden = true; cancel.hidden = confirm.hidden = false; cancel.focus(); };
  cancel.onclick = () => { refresh(); clear.focus(); };
  confirm.onclick = () => {
    note.clear(); refresh();
    // A kept selection is disabled if the delete was refused.
    (note.current().warning ? clear : target).focus();
  };
  refresh();
  function recall() {
    const { state } = note.current();
    const part = parts.find(p => p === state.target.member);
    const context = disclosure('The question you came from', element('p', reading.question));
    // A selection can stand alone. The initial column is also a selection,
    // so describe the control without guessing what the reader noticed.
    if (part) context.append(element('p', 'Selected part · ' + partLabels[part]));
    if (state.prediction.trim()) context.append(element('p', 'You expected “' + state.prediction + '”'));
    if (state.uncertainty.trim()) context.append(element('p', 'You wondered “' + state.uncertainty + '”'));
    return context;
  }
  return { container, recall, ask(kind: Support) { note.record({ type: 'help', kind }); showStatus(); } };
}
