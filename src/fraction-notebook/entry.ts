// Choose the reader before importing any editor, storage or chat modules.
// Ordinary notebooks retain their existing bootstrap and recovery paths.
const params = new URLSearchParams(location.search);
if (params.get('notebook') === 'matrix' && params.get('journey') === 'inverse' && !params.has('document')) {
  const root = document.querySelector<HTMLElement>('#app')!;
  try {
    const pin = params.get('pin');
    const source = pin === null
      ? (await import('../../content/authoring/journeys/inverse.ts')).inverse
      : await (await import('./journey-store.ts')).loadPinned(pin);
    const { mountInverse } = await import('./journey-reader.ts');
    const dispose = mountInverse(root, source);
    import.meta.hot?.dispose(dispose);
  } catch (error) {
    root.setAttribute('role', 'alert');
    root.textContent = 'The guide could not open. Reload to retry. ' + String(error);
  }
} else {
  await import('./app.ts');
}
export {};
