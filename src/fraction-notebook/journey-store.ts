import { openAtomicRecord } from '../notebook/atomic-record.ts';
import { JourneyGap } from './journey-address.ts';
import { inverseCandidate, readPinned, type PinnedJourney } from './journey-transfer.ts';

async function openSnapshot(digest: string) {
  if (!/^[0-9a-f]{64}$/.test(digest))
    throw new JourneyGap('invalid-transfer', 'Use the exact link created by importing the guide.');
  // One atomic record per edition. A newer source cannot rewrite another
  // edition, even if both authors saved at the same notebook revision.
  return openAtomicRecord<PinnedJourney | null>('kp.pinned-journey.v1.' + digest, raw => {
    if (raw === null) return null;
    const snapshot = readPinned(raw);
    if (snapshot.digest !== digest) throw new JourneyGap('source-conflict', 'Another guide occupies this slot. The existing data was retained.');
    return snapshot;
  }, null);
}

type Open = (digest: string) => Promise<Pick<Awaited<ReturnType<typeof openSnapshot>>, 'read' | 'change' | 'close'>>;

export async function installPinned(raw: unknown, signal: AbortSignal, open: Open = openSnapshot) {
  signal.throwIfAborted();
  const data = readPinned(raw);
  inverseCandidate(data.journey);
  const record = await open(data.digest);
  try {
    signal.throwIfAborted();
    await record.change(previous => {
      signal.throwIfAborted();
      if (previous && JSON.stringify(previous) !== JSON.stringify(data))
        throw new JourneyGap('source-conflict', 'Keep the original guide and reconcile this conflicting export.');
      return previous ?? data;
    });
    signal.throwIfAborted();
    return '/experiments/fraction-notebook/?notebook=matrix&journey=inverse&pin=' + data.digest;
  } finally { record.close(); }
}

export async function loadPinned(digest: string, open: Open = openSnapshot) {
  const record = await open(digest);
  try {
    const saved = await record.read();
    if (!saved || saved.digest !== digest)
      throw new JourneyGap('missing-source', 'This edition is missing here. Import its original JSON in the matrix notebook.');
    return saved.journey;
  } finally { record.close(); }
}
