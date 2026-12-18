import 'prosemirror-view/style/prosemirror.css';
import '@fontsource/source-serif-4/latin-300.css';
import '@fontsource/source-serif-4/latin-300-italic.css';
import '@fontsource/source-serif-4/latin-500.css';
import '@fontsource/source-serif-4/latin-600.css';
import 'katex/dist/katex.min.css';
import './style.css';
import './theme.css';
import './math.css';
import './journey.css';
import type { Journey, Reading } from './journey-compose.ts';
import { inverseCandidate } from './journey-transfer.ts';
import { disclosure, element, reflection } from './journey-reflection.ts';
import { evidenceOwner } from './journey-evidence.ts';
import { places } from './journey-place.ts';
import { applyStyles, savedStyleSettings } from './styles.ts';
import { sha256 } from '../kernel/sha256.ts';

export function mountInverse(root: HTMLElement, source: Journey) {
  const { journey: { guide }, route, focus, sideReading } = inverseCandidate(source);
  const focusId = focus.passage.id;
  applyStyles(savedStyleSettings());
  document.title = guide.title + ' · Kinetic Press';
  const main = element('div'), side = element('div'), article = element('article'), algebra = element('article');
  main.className = side.className = 'fn-journey';
  main.append(article); side.append(algebra);
  const note = reflection(guide.id, focus);
  const inspect = element('button', sideReading.passage.purpose);
  const back = element('button', 'Return to the columns');
  const anchor = '#' + focus.passage.id, path = anchor + '/' + sideReading.passage.id;
  const disclosures = new Map<string, HTMLDetailsElement>();
  const slots = new Map<HTMLDetailsElement, { reading: Reading; host: HTMLElement }>();
  const owner = evidenceOwner();
  const edition = sha256(JSON.stringify(guide));
  let current: HTMLElement | undefined, closed = false, suspended = false;
  function release() {
    owner.release();
    if (current) { current.replaceChildren(); current.style.removeProperty('min-height'); }
    current = undefined;
  }
  function show(reading: Reading, host: HTMLElement) {
    if (closed || suspended || current === host) return;
    release(); current = host;
    void owner.show(host, reading, edition);
  }
  function track(key: string, control: HTMLDetailsElement) {
    disclosures.set(key, control);
    return control;
  }
  function evidence(reading: Reading, id = reading.passage.id) {
    const host = element('div'); host.className = 'fn-journey-view';
    const { at } = reading.passage;
    const caption = at.view === 'graph' ? 'Compare the arrows' : at.view === 'columns' ? 'Follow the columns'
      : at.view === 'explanation' ? 'See the projection' : 'See the equation';
    const control = track(id + '-view', disclosure(caption, host));
    slots.set(control, { reading, host });
    control.ontoggle = () => {
      if (main.hidden || suspended || closed) return;
      if (!control.open) { if (current === host) release(); return; }
      for (const other of slots.keys()) if (other !== control) other.open = false;
      show(reading, host);
    };
    return control;
  }
  const jump = element('a', 'Go to the column question'); jump.href = anchor;
  article.append(element('h1', guide.title), element('p', guide.introduction), jump);
  for (const part of route) {
    const p = part.passage, section = element('section');
    section.id = p.id;
    const question = element('p', part.question);
    const hint = track(p.id + '-hint', disclosure('Hint', element('p', p.hint)));
    const answer = track(p.id + '-answer', disclosure('Show the reasoning', element('p', part.answer)));
    section.append(element('h2', p.purpose), question);
    if (part === focus) {
      section.append(track(p.id + '-note', note.container));
      // Restoring an open disclosure also fires "toggle". Only activation
      // of a closed summary by the reader is a fresh request for help.
      hint.querySelector('summary')!.onclick = () => { if (!hint.open && !closed) note.ask('hint'); };
      answer.querySelector('summary')!.onclick = () => { if (!answer.open && !closed) note.ask('reasoning'); };
    }
    section.append(hint, evidence(part), answer);
    if (part === focus) section.append(inspect);
    else if (part.detour) {
      const extra = part.detour;
      // The same explanation can appear under several questions. Keep
      // its open state with this caller. A passage ID cannot contain ':'.
      const key = p.id + ':detour';
      const view = evidence(extra, key);
      const more = track(key, disclosure(extra.passage.purpose, element('p', extra.question), view, element('p', extra.answer)));
      more.ontoggle = () => { if (!more.open) view.open = false; };
      section.append(more);
    }
    article.append(section);
  }
  const sideView = element('div'); sideView.className = 'fn-journey-view fn-journey-algebra';
  const heading = element('h1', sideReading.passage.purpose); heading.tabIndex = -1;
  let context: HTMLDetailsElement | undefined;
  algebra.append(element('small', guide.title), heading, element('p', sideReading.question),
    sideView, disclosure('Hint', element('p', sideReading.passage.hint)), element('p', sideReading.answer), back);
  side.hidden = true;
  root.replaceChildren(main, side);
  const book = places(edition, main, side, disclosures);
  const recovered = location.hash === path && book.recover();
  let shown = false;
  function open(onSide: boolean, initial = false) {
    if (closed || suspended) return;
    release();
    main.hidden = onSide; side.hidden = !onSide;
    const position = book.current();
    if (initial) for (const [key, control] of disclosures) control.open = position.open.includes(key);
    // The reminder contains private text. Never leave a second copy in a
    // hidden panel when the reader returns and edits or deletes the note.
    context?.remove();
    context = undefined;
    if (onSide) {
      context = note.recall(); heading.after(context);
      show(sideReading, sideView);
      side.scrollTop = position.sideTop;
      heading.focus({ preventScroll: true });
    } else {
      for (const [control, slot] of slots) if (control.open) {
        // Reserve the old height only while reopening the same view at
        // the same width. The column player mounts after fonts are ready.
        if (main.clientWidth === position.width && position.height) slot.host.style.minHeight = position.height + 'px';
        show(slot.reading, slot.host);
        break;
      }
      if (!shown && location.hash === anchor && !book.saved())
        document.getElementById(focusId)?.scrollIntoView();
      else main.scrollTop = position.mainTop;
      if (shown) inspect.focus({ preventScroll: true });
    }
    shown = true;
  }
  function navigate() {
    if (closed || suspended) return;
    const away = location.hash === path;
    if (away === main.hidden) return;
    book.capture(current); open(away);
  }
  inspect.onclick = () => {
    if (main.hidden) return;
    note.ask('algebra');
    book.capture(current); book.follow(path); open(true);
  };
  back.onclick = () => {
    if (side.hidden) return;
    if (book.saved()?.fromMain && history.length > 1) history.back();
    else {
      book.capture(current); book.returnHere(anchor); open(false);
      if (!recovered) document.getElementById(focusId)?.scrollIntoView();
    }
  };
  // During pagehide Firefox may already have selected the destination
  // history entry. Only update the currently displayed page while active.
  function remember() {
    if (closed || suspended || main.hidden) return;
    book.capture(current);
    try { book.remember(); } catch { /* Explicit navigation also captures this place. */ }
  }
  function leaving(event: PageTransitionEvent) {
    book.capture(current);
    if (event.persisted) { suspended = true; release(); }
    else dispose();
  }
  function returning(event: PageTransitionEvent) {
    if (event.persisted && !closed) { suspended = false; open(location.hash === path); }
  }
  function dispose() {
    if (closed) return;
    closed = true;
    main.removeEventListener('toggle', remember, true);
    main.removeEventListener('scrollend', remember);
    window.removeEventListener('popstate', navigate);
    window.removeEventListener('pagehide', leaving);
    window.removeEventListener('pageshow', returning);
    owner.dispose(); root.replaceChildren();
  }
  main.addEventListener('toggle', remember, true);
  main.addEventListener('scrollend', remember);
  window.addEventListener('popstate', navigate);
  window.addEventListener('pagehide', leaving);
  window.addEventListener('pageshow', returning);
  open(location.hash === path, true);
  return dispose;
}
