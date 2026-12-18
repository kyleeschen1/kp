import { journeyLimit } from './journey-compose.ts';
import { array, exact, object, text } from './json.ts';

export interface Place {
  readonly mainTop: number;
  readonly sideTop: number;
  readonly open: readonly string[];
  readonly width: number;
  readonly height: number;
}

export const beginning: Place = { mainTop: 0, sideTop: 0, open: [], width: 0, height: 0 };

function distance(raw: unknown) {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0 || raw > 1000000) throw new Error('Invalid position');
  return raw;
}

// Per main passage: hint, view, answer, and either a note or a detour with a view.
const disclosureLimit = 5 * journeyLimit;
export function readPlace(raw: unknown): Place | undefined {
  try {
    const v = object(raw);
    exact(v, ['mainTop', 'sideTop', 'open', 'width', 'height']);
    return { mainTop: distance(v['mainTop']), sideTop: distance(v['sideTop']),
      open: array(v['open'], disclosureLimit).map(s => text(s, 100)), width: distance(v['width']), height: distance(v['height']) };
  } catch { return undefined; }
}

// History entries may survive reload or be replaced by a direct link.
// Store only document geometry and disclosure keys here, never answers.
export function places(key: string, main: HTMLElement, side: HTMLElement, disclosures: ReadonlyMap<string, HTMLDetailsElement>) {
  const saved = () => {
    const row: unknown = history.state;
    if (!row || typeof row !== 'object' || !('journey' in row) || row.journey !== key || !('place' in row)) return;
    const place = readPlace(row.place);
    if (place) return { place, fromMain: 'fromMain' in row && row.fromMain === true };
    return;
  };
  const bookmark = 'kp.journey.place.v1.' + key;
  const stored = () => {
    try { return readPlace(JSON.parse(localStorage.getItem(bookmark) ?? 'null')); }
    catch { return; }
  };
  // A copied link may open tomorrow in a new tab with no history. Restore
  // the last deliberate departure on this device only for that same guide.
  let position = saved()?.place ?? beginning;
  const recover = () => {
    if (saved()) return true;
    const old = stored();
    if (old) position = old;
    return !!old;
  };
  const capture = (view?: HTMLElement) => {
    if (!main.hidden) {
      position = { ...position, mainTop: Math.max(0, main.scrollTop), width: main.clientWidth, height: view?.offsetHeight ?? 0,
        open: [...disclosures].filter(([, node]) => node.open).map(([id]) => id) };
    } else if (!side.hidden) position = { ...position, sideTop: Math.max(0, side.scrollTop) };
  };
  const entry = (fromMain: boolean) => ({ journey: key, place: position, fromMain });
  return {
    saved, capture, recover,
    current: () => position,
    remember() { history.replaceState(entry(saved()?.fromMain ?? false), ''); },
    follow(hash: string) {
      history.replaceState(entry(false), '');
      position = { ...position, sideTop: 0 };
      history.pushState(entry(true), '', hash);
      try { localStorage.setItem(bookmark, JSON.stringify(position)); }
      catch { /* History and the current reading still work without persistence. */ }
    },
    returnHere(hash: string) { history.replaceState(entry(false), '', hash); }
  };
}
