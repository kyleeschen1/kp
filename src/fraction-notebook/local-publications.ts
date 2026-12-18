import { openAtomicRecord } from '../notebook/atomic-record.ts';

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
