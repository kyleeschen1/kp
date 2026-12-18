import { JourneyGap } from './journey-address.ts';
import type { Reading } from './journey-compose.ts';
import { loadMathReading } from './math-reading.ts';
import { prepareMathNotebook, type MathNotebookKind } from './math-document.ts';

export function readingKind(reading: Reading): MathNotebookKind {
  switch (reading.evidence.type) {
    case 'matrixObject': return 'matrix';
    case 'projectionObject': return 'projection';
    case 'compositionObject': return 'composition';
    case 'mathObject': return 'quadratic';
  }
}

// The evidence is a read-only projection. The source pin and its full
// revision are never replaced by this single-cell rendering input.
export function readingInput(reading: Reading) {
  const kind = readingKind(reading);
  return prepareMathNotebook(kind, { ...reading.notebook, cells: [reading.evidence] }).notebook;
}

export function evidenceOwner(load = loadMathReading) {
  let generation = 0, disposed = false;
  let mounted: { dispose(): void } | undefined;
  function release() {
    ++generation;
    const previous = mounted;
    mounted = undefined;
    previous?.dispose();
  }
  async function show(host: HTMLElement, reading: Reading, playbackScope?: string) {
    if (disposed) return;
    release();
    const ticket = generation;
    delete host.dataset['repair'];
    host.textContent = 'Opening the notebook…';
    try {
      const { mountReading } = await load(readingKind(reading));
      if (ticket !== generation || !host.isConnected) return;
      const input = readingInput(reading);
      host.replaceChildren();
      mounted = mountReading(host, input, () => {}, undefined, playbackScope);
    } catch (error) {
      if (ticket !== generation) return;
      const issue = new JourneyGap('unsupported-view', 'Could not open this view. Reopen it to retry. ' +
        (error instanceof Error ? error.message : 'Check the source.'));
      host.textContent = issue.message;
      host.dataset['repair'] = issue.code;
    }
  }
  return { show, release, dispose() { disposed = true; release(); } };
}
