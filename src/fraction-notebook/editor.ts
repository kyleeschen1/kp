import { type Node as ProseNode } from 'prosemirror-model';
import { EditorState, Plugin, TextSelection, NodeSelection, Selection, type Command, type SelectionBookmark, type Transaction } from 'prosemirror-state';
import { EditorView, type NodeView, type DirectEditorProps } from 'prosemirror-view';
import { baseKeymap, toggleMark } from 'prosemirror-commands';
import { history, undo, redo } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { EditorView as CodeView, keymap as codeKeymap, lineNumbers, drawSelection, highlightActiveLine } from '@codemirror/view';
import { Compartment } from '@codemirror/state';
import type { LineMode } from './numbers.ts';
import { defaultKeymap } from '@codemirror/commands';
import { json } from '@codemirror/lang-json';
import { syntaxHighlighting, HighlightStyle } from '@codemirror/language';
import { tags } from '@lezer/highlight';
import { vim, getCM, Vim } from '@replit/codemirror-vim';
import { type FractionNotebook, type Mark } from './model.ts';
import { activeLine } from './active-line.ts';

export { schema, toProse, fromProse } from './schema.ts';
import { fromProse, schema, toProse } from './schema.ts';
import { selectedObject } from './inspector.ts';
import { createInlinePlugin, enterInline } from './inline-plugin.ts';
import { InlineSourceView } from './inline-view.ts';
import { preparePastedSlice } from './clipboard.ts';
import { BlockView } from './block-view.ts';
import { emptyBlock, splitContentBlock, nestBlock, outdentBlock, moveBlock, withinStructureLimits, toggleBlockFold } from './structure.ts';
import type { CommandRegistry } from '../editor-commands/registry.ts';
import { proseVim, setVimMode, vimKey } from './vim.ts';

/** A split/paste keeps one original identity and gives new cells fresh UUIDs.
 * Positions are editor addresses, never persistent notebook identity. */
export const notebookIdentities = new Plugin({ filterTransaction: tr => !tr.docChanged || withinStructureLimits(tr.doc), appendTransaction(transactions, _old, state) {
  if (!transactions.some(tr => tr.docChanged)) return null;
  const seen = new Set<string>(), tr = state.tr;
  state.doc.descendants((node, position) => {
    if (!Object.hasOwn(node.attrs, 'id')) return;
    const id: unknown = node.attrs['id'];
    if (typeof id !== 'string' || seen.has(id)) tr.setNodeMarkup(position, undefined, { ...node.attrs, id: crypto.randomUUID() });
    else seen.add(id);
  });
  return tr.docChanged ? tr : null;
} });

// The required story is also a text block, so ProseMirror's generic default
// can choose it when splitting prose. Enter must create a paragraph instead.
const enterField: Command = (state, dispatch) => {
  const { $from } = state.selection, name = $from.parent.type.name;
  if (name === 'paragraph') return splitContentBlock(state, dispatch);
  if (name === 'blockTitle') {
    dispatch?.(state.tr.setSelection(Selection.near(state.doc.resolve($from.after()), 1)).scrollIntoView()); return true;
  }
  if (!['title', 'authorCredit', 'caption'].includes(name)) return false;
  const insideHeader = name !== 'caption' && $from.indexAfter(1) < $from.node(1).childCount;
  const pos = insideHeader ? $from.after() : $from.after(1), tr = state.tr;
  if (!insideHeader && tr.doc.nodeAt(pos)?.type.name !== 'block') tr.insert(pos, emptyBlock());
  if (dispatch) dispatch(tr.setSelection(Selection.near(tr.doc.resolve(pos), 1)).scrollIntoView());
  return true;
};

export interface SourceWorkspace {
  host: HTMLElement;
  open: () => void;
  close: () => void;
  run: () => void;
}
export interface NotebookEditorExtension {
  readonly plugins: readonly Plugin[];
  readonly nodeViews: DirectEditorProps['nodeViews'];
  readonly label: string;
  readonly paste?: (view: EditorView, slice: import('prosemirror-model').Slice) => boolean;
  readonly beforeRender?: (doc: ProseNode, previous: ProseNode) => void;
}
interface DraftOwner {
  current(): FractionNotebook;
  commit(draft: FractionNotebook): void;
  reject(message: string): void;
}

// Validate once after all appended identity repairs, before publishing either
// the new view or its history. Draft validity is independent of preview success.
export function applyNotebookEdit(state: EditorState, transaction: Transaction, basis: FractionNotebook) {
  const next = state.applyTransaction(transaction);
  if (!next.transactions.some(tr => tr.docChanged)) {
    if (transaction.docChanged && !withinStructureLimits(transaction.doc))
      return { kind: 'rejected', message: 'This edit exceeds the notebook structure limits. Try a smaller change.' } as const;
    return { kind: 'unchanged', ...next } as const;
  }
  try {
    return { kind: 'edited', ...next, draft: fromProse(next.state.doc, basis) } as const;
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return { kind: 'rejected', message: `Edit not applied. ${reason} The previous draft is unchanged.` } as const;
  }
}

export function mountFractionEditor(root: HTMLElement, drafts: DraftOwner, onSelect: (id: string) => void, onMode: (mode: string) => void = () => {}, workspace?: SourceWorkspace, registry?: CommandRegistry, fold?: (id: string) => void, extension?: NotebookEditorExtension) {
  let source: SpecificationView | undefined, bookmark: SelectionBookmark | undefined, scrollTop = 0;
  const closeSource = () => { source?.close(); };
  const sourceWorkspace = workspace && { ...workspace,
    open() { bookmark = view.state.selection.getBookmark(); scrollTop = root.scrollTop; workspace.open(); },
    close() { workspace.close(); if (bookmark) view.dispatch(view.state.tr.setSelection(bookmark.resolve(view.state.doc))); bookmark = undefined; view.focus(); root.scrollTop = scrollTop; }
  };
  const registered = (id: string, command: Command): Command => (state, dispatch, editor) => {
    if (!registry || !dispatch) return command(state, dispatch, editor);
    void registry.invoke(id, { scope: 'notebook', element: view.dom }); return true;
  };
  const view = new EditorView(root, {
    state: EditorState.create({ doc: toProse(drafts.current()), plugins: [notebookIdentities, history(), ...(extension?.plugins ?? []), proseVim(), activeLine(), createInlinePlugin(), keymap({ 'Mod-z': registered('notebook.undo', undo), 'Mod-Shift-z': registered('notebook.redo', redo), 'Mod-y': registered('notebook.redo', redo),
      'Mod-b': registered('notebook.bold', toggleMark(schema.marks['strong']!)), 'Mod-i': registered('notebook.italic', toggleMark(schema.marks['em']!)), Enter: enterField,
      Tab: registered('notebook.block.nest', nestBlock), 'Shift-Tab': registered('notebook.block.outdent', outdentBlock), 'Alt-ArrowUp': registered('notebook.block.move-up', moveBlock(-1)), 'Alt-ArrowDown': registered('notebook.block.move-down', moveBlock(1)),
      ArrowLeft: enterInline(-1), ArrowRight: enterInline(1), Backspace: enterInline(-1) }), keymap(baseKeymap)] }),
    attributes: { 'aria-label': extension?.label ?? 'Fraction notebook', spellcheck: 'true' },
    nodeViews: { block: node => new BlockView(node, id => { if (fold) fold(id); else { toggleBlockFold(id)(view.state, view.dispatch); view.focus(); } }), specification: (node, outer, getPos) => (source = new SpecificationView(node, outer, getPos, onMode, sourceWorkspace, registry)),
      link: (node, outer, getPos) => new InlineSourceView(node, outer, getPos), math: (node, outer, getPos) => new InlineSourceView(node, outer, getPos), ...extension?.nodeViews },
    handlePaste(view, _event, slice) {
      if (vimKey.getState(view.state) !== 'insert') return true;
      if (extension?.paste?.(view, slice)) return true;
      view.dispatch(view.state.tr.replaceSelection(preparePastedSlice(view.state.doc, slice)).setMeta('paste', true).setMeta('uiEvent', 'paste').scrollIntoView()); return true;
    },
    handleDOMEvents: { focus: view => { onMode(vimKey.getState(view.state) ?? 'normal'); return false; } },
    dispatchTransaction(transaction) {
      const next = applyNotebookEdit(view.state, transaction, drafts.current());
      if (next.kind === 'rejected') {
        // A native input event may already have mutated the editable DOM.
        view.updateState(view.state);
        drafts.reject(next.message);
        return;
      }
      // Resource projections must see the new document before its NodeViews
      // render. The editor document still owns persistent state and history.
      extension?.beforeRender?.(next.state.doc, view.state.doc); view.updateState(next.state);
      for (const tr of next.transactions) bookmark = bookmark?.map(tr.mapping);
      onMode(vimKey.getState(next.state) ?? 'normal');
      if (next.kind === 'edited') drafts.commit(next.draft);
      const node = selectedObject(view.state)?.node;
      const id: unknown = node?.attrs['id'];
      if (typeof id === 'string') onSelect(id);
    }
  });
  return {
    view,
    closeSource,
    toggleSource() { source?.toggle(); },
    sourceOpen: () => source?.isOpen() ?? false,
    numbers(mode: LineMode) { source?.numbers(mode); },
    run(command: Command) { const done = command(view.state, view.dispatch, view); view.focus(); return done; },
    normal() { setVimMode('normal')(view.state, view.dispatch); },
    toggleMode() {
      const code = document.activeElement instanceof HTMLElement ? CodeView.findFromDOM(document.activeElement) : null;
      const cm = code && getCM(code);
      if (cm && (root.contains(code.dom) || workspace?.host.contains(code.dom))) { Vim.handleKey(cm, cm.state.vim?.insertMode ? '<Esc>' : 'i', 'user'); code.focus(); }
      else { setVimMode(vimKey.getState(view.state) === 'insert' ? 'normal' : 'insert')(view.state, view.dispatch); view.focus(); }
    },
    mark(name: Mark) { toggleMark(schema.marks[name]!)(view.state, view.dispatch); view.focus(); },
    canMark(name: Mark) { return !source?.isOpen() && toggleMark(schema.marks[name]!)(view.state); },
    canUndo: () => undo(view.state), canRedo: () => redo(view.state),
    undo() { undo(view.state, view.dispatch); }, redo() { redo(view.state, view.dispatch); },
    reveal(id: string) {
      const tr = view.state.tr;
      view.state.doc.descendants((node, pos) => {
        if (node.attrs['id'] !== id) return;
        const resolved = view.state.doc.resolve(pos);
        for (let d = resolved.depth; d > 0; d--) if (resolved.node(d).type.name === 'block' && resolved.node(d).attrs['folded'])
          tr.setNodeMarkup(resolved.before(d), undefined, { ...resolved.node(d).attrs, folded: false });
      });
      if (tr.docChanged) view.dispatch(tr);
      view.state.doc.descendants((node, pos) => {
        if (node.attrs['id'] !== id) return;
        view.dispatch(view.state.tr.setSelection(!node.isTextblock ? NodeSelection.create(view.state.doc, pos) : TextSelection.create(view.state.doc, pos + 1)).scrollIntoView());
      }); view.focus();
    },
    dispose() { view.destroy(); }
  };
}

class SpecificationView implements NodeView {
  readonly dom = document.createElement('section');
  private readonly code: CodeView;
  private updating = false;
  private node: ProseNode;
  private readonly details = document.createElement('details');
  private readonly host = document.createElement('div');
  private active = false;
  private readonly gutter = new Compartment();
  private disposed = false;
  private readonly workspace: SourceWorkspace | undefined;
  constructor(node: ProseNode, outer: EditorView, getPos: () => number | undefined, onMode: (mode: string) => void, workspace?: SourceWorkspace, registry?: CommandRegistry) {
    this.workspace = workspace;
    this.node = node;
    this.dom.className = 'fn-specification'; this.dom.contentEditable = 'false';
    const details = this.details, summary = document.createElement('summary'); summary.textContent = 'Edit animation specification';
    if (registry) { summary.dataset['commandId'] = 'animation.toggle-source'; summary.onclick = event => { event.preventDefault(); void registry.invoke('animation.toggle-source', { scope: 'notebook', element: outer.dom }); }; }
    const help = document.createElement('p'); help.className = 'fn-code-help'; help.textContent = 'The opening caption is edited above. Edit remaining wording and focusRefs here; the nine mathematical moments retain their order.';
    const host = this.host; host.className = 'fn-code';
    host.append(help); details.append(summary, host); this.dom.append(details);
    const slot = document.createElement('div'); slot.className = 'fn-animation-slot'; slot.setAttribute('aria-label', 'Animation result'); this.dom.append(slot);
    host.addEventListener('focusin', () => {
      const pos = getPos(); if (pos !== undefined && !(outer.state.selection instanceof NodeSelection && outer.state.selection.from === pos)) {
        outer.dispatch(outer.state.tr.setSelection(NodeSelection.create(outer.state.doc, pos)));
      }
      reportMode();
    });
    this.code = new CodeView({ doc: node.textContent, parent: host, extensions: [vim(), json(), this.gutter.of([]), drawSelection(), highlightActiveLine(), syntaxHighlighting(HighlightStyle.define([
      { tag: tags.string, color: 'var(--fn-code-string)' }, { tag: tags.propertyName, color: 'var(--fn-code-property)' },
      { tag: tags.number, color: 'var(--fn-code-number)' }, { tag: tags.punctuation, color: 'var(--fn-code-punctuation)' }
    ])),
      codeKeymap.of([{ key: 'Mod-z', run: () => undo(outer.state, outer.dispatch) }, { key: 'Mod-Shift-z', run: () => redo(outer.state, outer.dispatch) },
        { key: 'Mod-y', run: () => redo(outer.state, outer.dispatch) },
        // Escape belongs to Vim; closing the panel must not steal its Normal
        // mode transition or redirect subsequent typing into the prose editor.
        { key: 'Mod-Enter', run: () => { this.close(); return true; } },
        { key: 'Shift-Enter', run: () => { workspace?.run(); return true; } }, ...defaultKeymap]),
      CodeView.updateListener.of(update => {
        if (this.updating || !update.docChanged) return;
        const pos = getPos(); if (pos === undefined) return;
        const text = update.state.doc.toString(), tr = outer.state.tr.replaceWith(pos + 1, pos + this.node.nodeSize - 1, text ? schema.text(text) : []);
        tr.setSelection(TextSelection.create(tr.doc, pos + 1 + update.state.selection.main.anchor, pos + 1 + update.state.selection.main.head));
        outer.dispatch(tr);
        // CodeMirror cannot dispatch while its update listener is running.
        // Restore the current outer value if the inner edit was refused.
        if (this.node.textContent !== text) queueMicrotask(() => {
          if (!this.disposed) this.update(this.node);
        });
        reportMode();
      }), CodeView.theme({ '&': { backgroundColor: 'transparent', color: 'var(--fn-text)', fontSize: 'var(--fn-code-size)' }, '.cm-content': { fontFamily: 'ui-monospace, monospace' }, '.cm-gutters': { backgroundColor: 'transparent', color: 'var(--fn-gutter)', border: 'none' }, '.cm-scroller': { overflow: 'auto', maxHeight: '540px' }, '&.cm-focused .cm-cursor': { borderLeftColor: 'var(--kp-editor-cursor)' }, '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'var(--fn-selection)' } })
    ] });
    // Extension facets must share the same CodeMirror instance. Fail visibly
    // if stale development chunks otherwise leave a silently nonmodal editor.
    const codeVim = getCM(this.code);
    if (!codeVim) throw new Error('JSON Vim did not attach. Reload after the development server finishes rebuilding.');
    const reportMode = () => {
      const mode = getCM(this.code)?.state.vim;
      const name = mode?.insertMode ? 'insert' : mode?.visualMode ? 'visual' : 'normal';
      this.code.dom.dataset['vimMode'] = name;
      if (this.code.hasFocus) onMode(name);
    };
    codeVim.on('vim-mode-change', reportMode);
    reportMode();
    details.addEventListener('toggle', () => {
      if (this.disposed || this.active === details.open) return;
      if (details.open) {
        this.active = true; workspace?.open(); workspace?.host.append(host);
        this.code.requestMeasure(); this.code.focus();
      } else this.close();
    });
  }
  isOpen() { return this.active; }
  toggle() { if (this.active) this.close(); else this.details.open = true; }
  numbers(mode: LineMode) {
    this.code.dispatch({ effects: this.gutter.reconfigure(mode === 'off' ? [] : lineNumbers({ formatNumber: (number, state) => {
      const active = state.doc.lineAt(state.selection.main.head).number;
      return String(mode === 'relative' && number !== active ? Math.abs(number - active) : number);
    } })) });
  }
  close() {
    if (!this.active) return;
    this.active = false; this.details.open = false; this.details.append(this.host); this.workspace?.close();
  }
  update(node: ProseNode) {
    if (node.type !== this.node.type) return false;
    this.node = node;
    const text = node.textContent;
    if (text !== this.code.state.doc.toString()) {
      this.updating = true;
      this.code.dispatch({ changes: { from: 0, to: this.code.state.doc.length, insert: text } });
      this.updating = false;
    }
    return true;
  }
  selectNode() { this.dom.classList.add('ProseMirror-selectednode'); }
  deselectNode() { this.dom.classList.remove('ProseMirror-selectednode'); }
  stopEvent() { return true; }
  ignoreMutation() { return true; }
  destroy() { this.close(); this.disposed = true; this.code.destroy(); }
}
