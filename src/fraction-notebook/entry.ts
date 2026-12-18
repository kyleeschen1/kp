// Choose the reader before importing any editor, storage or chat modules.
// Ordinary notebooks retain their existing bootstrap and recovery paths.
const params = new URLSearchParams(location.search);
if (params.get('notebook') === 'matrix' && params.get('journey') === 'inverse' && !params.has('document')) {
  const root = document.querySelector<HTMLElement>('#app')!;
  try {
    const { mountInverse } = await import('./journey-reader.ts');
    const dispose = mountInverse(root);
    import.meta.hot?.dispose(dispose);
  } catch (error) {
    root.setAttribute('role', 'alert');
    root.textContent = 'The guide could not open. Reload to retry. ' + String(error);
  }
} else {
  await import('./app.ts');
}
export {};
