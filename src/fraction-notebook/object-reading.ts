import { EditorState } from 'prosemirror-state';
import { EditorView, type DirectEditorProps, type NodeViewConstructor } from 'prosemirror-view';
import type { FractionNotebook } from './types.ts';
import { toProse } from './schema.ts';
import { BlockView } from './block-view.ts';

type Mount = (props: DirectEditorProps) => Pick<EditorView, 'updateState' | 'destroy'>;
interface ReadOnlyOwner {
  readonly playbackScope?: string;
  subscribe(fn: () => void): () => void;
  select(id: string): void;
  edit(): void;
  bind(): void;
  undo(): void;
}
interface Reading {
  nodeViews: Record<string, NodeViewConstructor>;
  update(next: FractionNotebook): void;
  dispose(): void;
}

// A reading owns one runtime and one document. Keep the family imports
// outside this module so a projection never initializes a quadratic graph.
export function objectReading(label: string, create: (initial: FractionNotebook, owner: ReadOnlyOwner) => Reading) {
  return (host: HTMLElement | null, initial: FractionNotebook, select: (id: string) => void,
    mount: Mount = props => new EditorView(host, props), playbackScope?: string) => {
    const listeners = new Set<() => void>();
    const reading = create(initial, {
      ...(playbackScope ? { playbackScope } : {}),
      select, subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
      edit() {}, bind() {}, undo() {}
    });
    const state = (value: FractionNotebook) => EditorState.create({ doc: toProse(value) });
    let view: ReturnType<Mount>, disposed = false;
    try {
      view = mount({ state: state(initial), editable: () => false,
        attributes: { 'aria-label': label + ' notebook reading' },
        nodeViews: { ...reading.nodeViews, block: node => new BlockView(node, () => {}) } });
    } catch (error) {
      listeners.clear(); reading.dispose(); throw error;
    }
    return {
      update(next: FractionNotebook) {
        if (disposed) return;
        const nextState = state(next);
        // Node views read the new runtime during ProseMirror reconciliation.
        // Notify surviving subscribers after removed views have unsubscribed.
        reading.update(next);
        view.updateState(nextState);
        listeners.forEach(fn => fn());
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        try { view.destroy(); } finally { listeners.clear(); reading.dispose(); }
      }
    };
  };
}
