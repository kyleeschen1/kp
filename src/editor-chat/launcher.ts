import type { CommandRegistry } from '../editor-commands/registry.ts';
import type { ChatSnapshot } from './protocol.ts';
import type { mountChatPanel } from './panel.ts';

export interface ChatWindowHost {
  attach(element: HTMLElement, focus: () => void): () => void;
  active(): boolean;
  activate(): void; cycle(): void; closed(): void;
}
export type ChatAuthoringSnapshot = Readonly<Pick<ChatSnapshot, 'branchId' | 'threadId' | 'phase' | 'messages'>>;
type Panel = ReturnType<typeof mountChatPanel>;
type Publish = (snapshot: ChatAuthoringSnapshot) => void;

// A revision tool can subscribe before the first open. Keep subscriptions
// with the notebook, and let the mounted panel own all conversation state.
export function chatAccess(load: () => Promise<(publish: Publish) => Panel>) {
  const listeners = new Set<Publish>();
  let panel: Panel | undefined, loading: Promise<void> | undefined, disposed = false;
  function open() {
    if (disposed) throw new Error('The chat has closed.');
    if (panel) { panel.open(); return; }
    loading ??= load().then(mount => {
      if (disposed) return;
      panel = mount(snapshot => { if (!disposed) for (const listener of listeners) listener(snapshot); });
      panel.open();
    }).finally(() => { loading = undefined; });
    return loading;
  }
  return { open, snapshot: () => panel?.snapshot(),
    stageDraft(text: string, expected: { branchId: string; threadId: string }) {
      if (disposed || !panel) throw new Error('Open chat and connect before staging a revision request.');
      panel.stageDraft(text, expected);
    },
    subscribe(listener: Publish) {
      if (disposed) throw new Error('The chat has closed.');
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    capture: (element?: HTMLElement | null) => panel?.capture(element),
    dispose() {
      if (disposed) return;
      disposed = true; listeners.clear(); panel?.dispose(); panel = undefined;
    }
  };
}

export function mountChat(body: HTMLElement, actions: HTMLElement, layout: () => void, windowHost: ChatWindowHost, registry: CommandRegistry) {
  const launcher = document.createElement('button');
  launcher.type = 'button'; launcher.textContent = 'Chat';
  launcher.setAttribute('aria-expanded', 'false'); launcher.setAttribute('aria-controls', 'kp-chat'); actions.append(launcher);
  const access = chatAccess(async () => {
    const { mountChatPanel } = await import('./panel.ts');
    return publish => {
      const panel = mountChatPanel(body, actions, layout, windowHost, registry, publish);
      launcher.remove();
      return panel;
    };
  });
  const command = registry.add({ id: 'workspace.open-chat', title: 'Open chat', category: 'Workspace', scope: 'workspace', run: access.open });
  command.bind(launcher);
  let restore = false;
  try { restore = sessionStorage.getItem('kp.editor-chat.open') === 'true'; } catch { /* Optional preference. */ }
  return {
    ...access,
    // Let the registry report import failures and leave the launcher usable.
    restoring: restore ? command.invoke() : undefined,
    open() { void command.invoke(); },
    dispose() { command.dispose(); access.dispose(); launcher.remove(); }
  };
}
