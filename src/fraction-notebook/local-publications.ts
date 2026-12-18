import { openAtomicRecord } from '../notebook/atomic-record.ts';

// Successful background refreshes remain quiet. A problem retaining or
// updating a source must reach the notebook's visible diagnostic area.
export interface PublicationReporter {
  success(message: string): void;
  problem(message: string): void;
}

// A broadcast is an invalidation hint. Before committing a choice, compare
// the exact validated snapshot that was offered with a fresh IndexedDB read.
// The same revision number can occur in a restored or conflicting record.
export function samePublication<T extends { readonly withdrawn: boolean }>(a: T | undefined, b: T | undefined) {
  return a === b || !!a && !!b && JSON.stringify(a) === JSON.stringify(b);
}

export function confirmedPublication<T extends { readonly withdrawn: boolean }>(offered: T, current: T | undefined): T {
  if (!current || current.withdrawn || !samePublication(offered, current))
    throw new Error('The source changed or was withdrawn. Reopen the choices and review the current revision.');
  return current;
}

// Publish one validated revision locally. Broadcast only invalidation, never
// the source itself. Every receiver reads the committed IndexedDB value.
export async function openLocalPublications<T>(name: string, read: (value: unknown) => readonly T[]) {
  const record = await openAtomicRecord<readonly T[]>(name, read, []);
  const channel = typeof BroadcastChannel === 'undefined' ? undefined : new BroadcastChannel(name);
  const listeners = new Set<() => void>(); let closed = false;
  const changed = () => { if (!closed) listeners.forEach(fn => fn()); };
  if (channel) channel.onmessage = changed;
  return {
    read: record.read,
    async change(write: (rows: readonly T[]) => readonly T[]) {
      await record.change(current => {
        if (closed) throw new Error('This notebook has closed.');
        return write(current);
      });
      if (!closed) { channel?.postMessage('changed'); changed(); }
    },
    subscribe(fn: () => void) { listeners.add(fn); return () => listeners.delete(fn); },
    close() { if (closed) return; closed = true; listeners.clear(); channel?.close(); record.close(); }
  };
}
