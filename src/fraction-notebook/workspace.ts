// Navigation into the back-forward cache suspends the notebook. A real
// departure and a hot reload release the same owners in the same order.
export function bindNotebookExit(target: Pick<Window, 'addEventListener' | 'removeEventListener'>,
  cleanup: readonly (() => void)[]) {
  let closed = false;
  function exit() {
    if (closed) return;
    closed = true;
    target.removeEventListener('pagehide', onHide);
    const errors = [];
    for (const release of cleanup) {
      try { release(); } catch (error) { errors.push(error); }
    }
    if (errors.length) throw new AggregateError(errors, 'Notebook cleanup failed');
  }
  function onHide(event: PageTransitionEvent) { if (!event.persisted) exit(); }
  target.addEventListener('pagehide', onHide);
  return exit;
}

export function workspaceFrames(paint: () => void, clock: AnimationFrameProvider = window) {
  let pending: number | undefined, disposed = false;
  function cancel() {
    if (pending !== undefined) clock.cancelAnimationFrame(pending);
    pending = undefined;
  }
  function refresh() {
    // An immediate refresh supersedes a previously scheduled measurement.
    cancel();
    if (!disposed) paint();
  }
  function schedule() {
    if (disposed || pending !== undefined) return;
    pending = clock.requestAnimationFrame(() => {
      pending = undefined;
      if (!disposed) paint();
    });
  }
  return { refresh, schedule, dispose() { disposed = true; cancel(); } };
}

/** One iframe remains mounted. Its box follows the document's animation slot,
 * or fills the focused result/reading pane; layout never reparents the player. */
export function mountWorkspace(root: HTMLElement, workspace: HTMLElement, documentPane: HTMLElement, editor: HTMLElement, result: HTMLElement) {
  const layout = () => {
    const editing = root.classList.contains('fn-editing'), focused = root.classList.contains('fn-focus');
    const box = workspace.getBoundingClientRect();
    if (!editing) {
      Object.assign(result.style, { left: '0px', top: '0px', width: '100%', height: '100%', visibility: 'visible' });
    } else if (focused) {
      const narrow = box.width <= 760;
      const percent = parseFloat(workspace.style.getPropertyValue('--notebook-width')) || 50;
      const left = narrow ? 0 : box.width * percent / 100 + 9;
      Object.assign(result.style, { left: `${left}px`, top: narrow ? '50%' : '0px', width: `${box.width - left}px`, height: narrow ? '50%' : '100%', visibility: 'visible' });
    } else {
      const slot = editor.querySelector('.fn-animation-slot')?.getBoundingClientRect();
      Object.assign(result.style, slot ? { left: `${slot.left - box.left}px`, top: `${slot.top - box.top}px`, width: `${slot.width}px`, height: `${slot.height}px`, visibility: 'visible' }
        : { visibility: 'hidden' });
    }
    documentPane.inert = !editing || focused;
  };
  const frames = workspaceFrames(layout);
  const { schedule } = frames;
  const observer = new ResizeObserver(schedule); observer.observe(workspace); observer.observe(editor.firstElementChild ?? editor);
  const mutation = new MutationObserver(schedule); mutation.observe(editor, { childList: true, subtree: true, attributes: true });
  editor.addEventListener('scroll', schedule, { passive: true });
  frames.refresh();
  return { refresh: frames.refresh, dispose() { frames.dispose(); observer.disconnect(); mutation.disconnect(); editor.removeEventListener('scroll', schedule); } };
}
