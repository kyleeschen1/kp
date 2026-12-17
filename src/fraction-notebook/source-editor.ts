import { EditorView as CodeView, keymap as codeKeymap, lineNumbers, drawSelection, highlightActiveLine } from '@codemirror/view';
import { Compartment } from '@codemirror/state';
import { defaultKeymap } from '@codemirror/commands';
import { json } from '@codemirror/lang-json';
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { vim, getCM, Vim } from '@replit/codemirror-vim';
import type { EditorView } from 'prosemirror-view';
import { TextSelection } from 'prosemirror-state';
import { undo, redo } from 'prosemirror-history';
import { schema } from './schema.ts';
import type { LineMode } from './numbers.ts';

/** ProseMirror owns the source and history. Read the current node at mount
 * and after dispatch so slow imports cannot reinstate an older revision. */
export class SourceEditor {
  private readonly code: CodeView;
  private readonly gutter = new Compartment();
  private updating = false;
  private disposed = false;

  constructor(host: HTMLElement, outer: EditorView, getPos: () => number | undefined,
    source: () => string, onMode: (mode: string) => void, close: () => void, run: () => void) {
    this.code = new CodeView({ doc: source(), parent: host, extensions: [vim(), json(), this.gutter.of([]), drawSelection(), highlightActiveLine(), syntaxHighlighting(HighlightStyle.define([
      { tag: tags.string, color: 'var(--fn-code-string)' }, { tag: tags.propertyName, color: 'var(--fn-code-property)' },
      { tag: tags.number, color: 'var(--fn-code-number)' }, { tag: tags.punctuation, color: 'var(--fn-code-punctuation)' }
    ])),
      codeKeymap.of([{ key: 'Mod-z', run: () => undo(outer.state, outer.dispatch) }, { key: 'Mod-Shift-z', run: () => redo(outer.state, outer.dispatch) },
        { key: 'Mod-y', run: () => redo(outer.state, outer.dispatch) },
        // Escape belongs to Vim; closing the panel must not steal its Normal
        // mode transition or redirect subsequent typing into the prose editor.
        { key: 'Mod-Enter', run: () => { close(); return true; } },
        { key: 'Shift-Enter', run: () => { run(); return true; } }, ...defaultKeymap]),
      CodeView.updateListener.of(update => {
        if (this.updating || !update.docChanged) return;
        const pos = getPos(); if (pos === undefined) return;
        const text = update.state.doc.toString(), tr = outer.state.tr.replaceWith(pos + 1, pos + source().length + 1, text ? schema.text(text) : []);
        tr.setSelection(TextSelection.create(tr.doc, pos + 1 + update.state.selection.main.anchor, pos + 1 + update.state.selection.main.head));
        outer.dispatch(tr);
        // CodeMirror cannot dispatch while its update listener is running.
        // Restore the current outer value if the inner edit was refused.
        if (source() !== text) queueMicrotask(() => {
          if (!this.disposed) this.update(source());
        });
        reportMode();
      }), CodeView.theme({ '&': { backgroundColor: 'transparent', color: 'var(--fn-text)', fontSize: 'var(--fn-code-size)' }, '.cm-content': { fontFamily: 'ui-monospace, monospace' }, '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--fn-gutter)', border: 'none' }, '.cm-scroller': { overflow: 'auto', maxHeight: '540px' }, '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--kp-editor-cursor)' }, '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'var(--fn-selection)' } })
    ] });
    // Extension facets must share the same CodeMirror instance. Fail visibly
    // if stale development chunks otherwise leave a silently nonmodal editor.
    const codeVim = getCM(this.code);
    if (!codeVim) {
      this.code.destroy();
      throw new Error('JSON Vim did not attach. Reload after the development server finishes rebuilding.');
    }
    const reportMode = () => {
      const mode = getCM(this.code)?.state.vim;
      const name = mode?.insertMode ? 'insert' : mode?.visualMode ? 'visual' : 'normal';
      this.code.dom.dataset['vimMode'] = name;
      if (this.code.hasFocus) onMode(name);
    };
    codeVim.on('vim-mode-change', reportMode);
    reportMode();
    this.code.dom.addEventListener('focusin', reportMode);
  }
  focus() { this.code.requestMeasure(); this.code.focus(); }
  modeAt(target: HTMLElement) {
    if (!this.code.dom.contains(target)) return undefined;
    return getCM(this.code)?.state.vim?.insertMode ? 'insert' : 'command';
  }
  toggleMode() {
    const cm = getCM(this.code);
    if (cm) Vim.handleKey(cm, cm.state.vim?.insertMode ? '<Esc>' : 'i', 'user');
    this.code.focus();
  }
  numbers(mode: LineMode) {
    this.code.dispatch({ effects: this.gutter.reconfigure(mode === 'off' ? [] : lineNumbers({ formatNumber: (number, state) => {
      const active = state.doc.lineAt(state.selection.main.head).number;
      return String(mode === 'relative' && number !== active ? Math.abs(number - active) : number);
    } })) });
  }
  update(text: string) {
    if (text === this.code.state.doc.toString()) return;
    this.updating = true;
    try { this.code.dispatch({ changes: { from: 0, to: this.code.state.doc.length, insert: text } }); }
    finally { this.updating = false; }
  }
  destroy() { this.disposed = true; this.code.destroy(); }
}
