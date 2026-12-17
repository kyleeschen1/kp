interface Player<Source> {
  progress(): number;
  update(source: Source, valid: boolean): void;
  dispose(): void;
}
type Mount<Source> = (position: number, settled: (progress: number) => void) => Player<Source>;
type Frame<Source> = { source: Source; valid: boolean; resource: { admitted: readonly string[] } };
type Position = { pin: string; progress: number };
const validPosition = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1;

// One position per occurrence and pane. Storage is optional, even when
// reading the localStorage property itself throws.
export function explanationPlayback<Source>(key: string, load: () => Promise<Mount<Source>>,
  visible: () => boolean, report: (message: string) => void,
  storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage) {
  let player: Player<Source> | undefined, frame: Frame<Source> | undefined, saved: Position | undefined;
  let pending: Promise<Mount<Source>> | undefined, generation = 0, disposed = false;
  function resume(pin: string) {
    if (saved?.pin === pin) return saved.progress;
    try {
      const item: unknown = JSON.parse(storage().getItem(key) ?? 'null');
      if (item && typeof item === 'object' && 'pin' in item && item.pin === pin &&
          'progress' in item && validPosition(item.progress)) return item.progress;
    } catch { /* Start fresh if the position cannot be read. */ }
    return 0;
  }
  function save(progress: number) {
    if (!frame || !validPosition(progress)) return;
    saved = { pin: JSON.stringify(frame.resource.admitted), progress };
    try { storage().setItem(key, JSON.stringify(saved)); } catch { /* Keep in memory until disposal. */ }
  }
  function stop() {
    ++generation; pending = undefined;
    if (!player) return;
    const old = player;
    save(old.progress());
    player = undefined; frame = undefined;
    old.dispose();
  }
  async function show(next: Frame<Source>) {
    if (disposed) return;
    if (!visible()) { stop(); return; }
    if (player && frame?.source === next.source && frame.valid === next.valid) return;
    const attempt = ++generation;
    try {
      if (!player) {
        // Many edits may share one import. Only the most recent visible
        // request can create a clock, even across fold/unfold or undo.
        const mount = await (pending ??= load());
        if (attempt !== generation || !visible()) return;
        let mounted: Player<Source> | undefined;
        mounted = mount(resume(JSON.stringify(next.resource.admitted)), progress => {
          if (mounted && player === mounted) save(progress);
        });
        player = mounted;
      }
      frame = next;
      player.update(next.source, next.valid);
    } catch (error) {
      if (attempt !== generation) return;
      stop(); report(String(error));
    }
  }
  return { show, stop, dispose() { disposed = true; stop(); } };
}

// ProseMirror constructs node views before attaching them. Bind visibility
// only once the pane owns the node, before starting a hidden player's import.
export function observeExplanation(dom: HTMLElement, id: string, owner: {
  select(id: string): void;
  undo(redo: boolean): void;
  subscribe(fn: () => void): () => void;
}, render: () => void) {
  let disposed = false, observer: MutationObserver | undefined;
  dom.onpointerdown = () => owner.select(id);
  dom.addEventListener('focusin', () => owner.select(id));
  dom.onkeydown = event => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); owner.undo(event.shiftKey); }
    if (event.key === 'Escape') { event.preventDefault(); dom.focus(); }
  };
  const refresh = () => { if (!disposed) render(); };
  const unsubscribe = owner.subscribe(refresh);
  queueMicrotask(() => {
    if (disposed) return;
    const pane = dom.closest('[aria-hidden]');
    if (pane) {
      observer = new MutationObserver(refresh);
      observer.observe(pane, { attributes: true, attributeFilter: ['aria-hidden'] });
    }
    render();
  });
  render();
  return () => { disposed = true; observer?.disconnect(); unsubscribe(); };
}
