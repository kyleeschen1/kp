import 'prosemirror-view/style/prosemirror.css';
import '@fontsource/source-serif-4/latin-300.css';
import '@fontsource/source-serif-4/latin-300-italic.css';
import '@fontsource/source-serif-4/latin-500.css';
import '@fontsource/source-serif-4/latin-600.css';
import 'katex/dist/katex.min.css';
import './style.css';
import './theme.css';
import './math.css';
import type { FractionNotebook } from './types.ts';
import { prepareMathNotebook } from './math-document.ts';
import { applyStyles, readStyleSettings } from './styles.ts';
import { CommandShortcut } from '../editor-commands/shortcut.ts';

const host = document.querySelector<HTMLElement>('#math-reading')!;
// Own cancellation before the first await: Firefox rejects in-flight imports
// when a preview leaves. A retired bootstrap must neither report nor mount.
let bootstrapStopped = false, bootstrapped = false;
const stopBootstrap = () => { bootstrapStopped = true; };
const resumeBootstrap = (event: PageTransitionEvent) => { if (event.persisted && !bootstrapped) location.reload(); };
window.addEventListener('pagehide', stopBootstrap, { once: true });
window.addEventListener('pageshow', resumeBootstrap);
async function startReading() {
  const kind = new URLSearchParams(location.search).get('notebook') ?? 'quadratic';
  if (kind !== 'composition' && kind !== 'projection' && kind !== 'matrix' && kind !== 'quadratic')
    throw new Error('Unknown mathematical notebook.');
  const { mountReading } = kind === 'matrix' ? await import('./matrix-reading.ts')
    : kind === 'projection' ? await import('./projection-reading.ts')
    : kind === 'composition' ? await import('./composition-reading.ts')
    : await import('./quadratic-reading.ts');
  if (bootstrapStopped) return;
  bootstrapped = true;
  window.removeEventListener('pagehide', stopBootstrap); window.removeEventListener('pageshow', resumeBootstrap);
  let reading: ReturnType<typeof mountReading> | undefined;
  const send = (data: object) => window.parent.postMessage({ protocol: 'kp.fraction-notebook.v1', ...data }, location.origin);
  let latest: FractionNotebook | undefined, active = false, disposed = false;
  const shortcut = new CommandShortcut();
  const render = () => {
    if (disposed || !active || !latest) return;
    if (reading) reading.update(latest);
    else reading = mountReading(host, latest, id => send({ kind: 'select', id }));
    send({ kind: 'applied', revision: latest.revision });
  };
  const suspend = () => {
    // The quadratic view has no playback clock and retains its graph state.
    if (kind !== 'quadratic') { reading?.dispose(); reading = undefined; }
  };
  const message = (event: MessageEvent) => {
    if (event.origin !== location.origin || event.source !== window.parent || event.data?.protocol !== 'kp.fraction-notebook.v1') return;
    try {
      const data = event.data;
      if (data.kind === 'styles') applyStyles(readStyleSettings(data.settings));
      if (data.kind === 'presentation') {
        active = data.animationOnly === false;
        if (!active) suspend();
        render();
      }
      if (data.kind === 'apply') { latest = prepareMathNotebook(kind, data.value.notebook).notebook; render(); }
      if (data.kind === 'reveal' && typeof data.id === 'string') [...host.querySelectorAll<HTMLElement>('[data-cell-id]')].find(el => el.dataset['cellId'] === data.id)?.scrollIntoView({ block: 'center' });
    } catch (error) { send({ kind: 'error', message: String(error) }); }
  };
  const focus = () => send({ kind: 'window-focus' });
  const key = (event: KeyboardEvent) => {
    const command = shortcut.next(event, performance.now());
    if (command !== 'pass') { event.preventDefault(); if (command === 'open') send({ kind: 'commands-open' }); }
    else if (event.ctrlKey && event.code === 'Backquote') { event.preventDefault(); send({ kind: 'window-cycle', reverse: event.shiftKey }); }
  };
  window.addEventListener('message', message); document.addEventListener('pointerdown', focus); document.addEventListener('keydown', key, true);
  const dispose = () => {
    if (disposed) return; disposed = true;
    window.removeEventListener('pagehide', leaving); window.removeEventListener('pageshow', returning);
    window.removeEventListener('message', message); document.removeEventListener('pointerdown', focus); document.removeEventListener('keydown', key, true);
    reading?.dispose();
  };
  const leaving = (event: PageTransitionEvent) => {
    if (!event.persisted) { dispose(); return; }
    // A frozen page releases active playback but retains its message owner. The
    // parent also survives BFCache, so restore from the latest admitted notebook.
    suspend();
  };
  const returning = (event: PageTransitionEvent) => { if (event.persisted) render(); };
  window.addEventListener('pagehide', leaving); window.addEventListener('pageshow', returning);
  if (import.meta.hot) import.meta.hot.dispose(dispose);
  send({ kind: 'ready' });
}
void startReading().catch(error => {
  if (bootstrapStopped) return;
  const message = `Could not load the mathematical reading: ${String(error)}. Reload to retry.`;
  host.textContent = message; host.setAttribute('role', 'alert');
  window.parent.postMessage({ protocol: 'kp.fraction-notebook.v1', kind: 'error', message }, location.origin);
});
if (import.meta.hot) import.meta.hot.dispose(() => {
  stopBootstrap(); window.removeEventListener('pagehide', stopBootstrap); window.removeEventListener('pageshow', resumeBootstrap);
});
