import { openAtomicRecord } from '../notebook/atomic-record.ts';
import { object, exact, readNotebook, type FractionNotebook } from './model.ts';
interface StoredDraft { readonly draft: FractionNotebook; readonly lastValid: FractionNotebook }
export function readStoredDraft(value: unknown, expectedId: FractionNotebook['id']): StoredDraft {
  const data = object(value); exact(data, ['draft', 'lastValid']);
  const draft = readNotebook(data['draft']), lastValid = readNotebook(data['lastValid']);
  if (draft.id !== expectedId) throw new Error('Saved data belongs to a different notebook.');
  if (draft.id !== lastValid.id || lastValid.revision > draft.revision) throw new Error('Stored preview does not belong to this draft revision.');
  return { draft, lastValid };
}
/** Opening an absent legacy database is aborted, never seeded or overwritten. */
async function readExisting(name: string): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name); let absent = false, abandoned = false;
    request.onupgradeneeded = () => { absent = true; request.transaction?.abort(); };
    request.onblocked = () => { abandoned = true; reject(new Error('Close the incompatible notebook tab before upgrading.')); };
    request.onerror = () => absent ? resolve(undefined) : reject(request.error);
    request.onsuccess = () => {
      const db = request.result; if (abandoned) { db.close(); return; }
      try {
        const tx = db.transaction('workspace', 'readonly'), read = tx.objectStore('workspace').get('documents');
        read.onsuccess = () => resolve(read.result); read.onerror = () => reject(read.error);
        tx.oncomplete = () => db.close(); tx.onabort = () => { db.close(); reject(tx.error); };
      } catch (error) { db.close(); reject(error); }
    };
  });
}
// An import URL alone cannot create a new document from the demo fixture.
export async function savedFractionDraft(name: string, id: FractionNotebook['id']) {
  const value = await readExisting(name);
  if (value === undefined) throw new Error('This notebook is unavailable here. Open its JSON file in the matching notebook.');
  return readStoredDraft(value, id).draft;
}

export async function openFractionDraft(seed: FractionNotebook, name = 'kp-fraction-notebook-v3', legacyName: string | null = 'kp-fraction-notebook-v2') {
  const parse = (value: unknown) => readStoredDraft(value, seed.id);
  const existing = await readExisting(name);
  const source = existing ?? (legacyName === null ? undefined : await readExisting(legacyName) ?? await readExisting('kp-fraction-notebook-v1'));
  const initial = source === undefined ? { draft: seed, lastValid: seed } : parse(source);
  const record = await openAtomicRecord(name, parse, initial);
  return {
    read: record.read, close: record.close,
    save: (basis: number, draft: FractionNotebook) => record.change(current => {
      if (current.draft.revision !== basis || draft.revision !== basis + 1 || draft.id !== current.draft.id) throw new Error('Another tab changed the saved notebook. Your draft is retained in this tab; download it before reloading to reconcile.');
      return { ...current, draft };
    }),
    accept: (revision: number) => record.change(current => current.draft.revision === revision ? { ...current, lastValid: current.draft } : current)
  };
}

type TabStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function notebookTab(access: () => TabStorage = () => sessionStorage) {
  return {
    preference(key: string) {
      try { return access().getItem(key); } catch { return null; }
    },
    remember(key: string, value: string) {
      try { access().setItem(key, value); } catch { /* This tab can keep its current UI state. */ }
    },
    recover(key: string, saved: FractionNotebook, legacy: readonly string[] = [], durableError?: string) {
      // Preserve the original bytes until a valid snapshot is selected.
      // A failed read cannot grant permission to replace an unknown value.
      let draft = saved, error = durableError;
      let active = key, raw: string | null = null, writable = false;
      try {
        for (const candidate of [key, ...legacy]) {
          raw = access().getItem(candidate);
          if (raw !== null) { active = candidate; break; }
        }
        writable = true;
      } catch { /* Durable writes can still proceed without session storage. */ }

      function clear() {
        if (!writable || raw === null) return;
        try {
          if (access().getItem(active) !== raw) { writable = false; return; }
          access().removeItem(active);
          raw = null; active = key;
        } catch { /* A committed draft stays committed even if cleanup fails. */ }
      }
      if (writable && raw !== null) {
        try {
          const recovered = readNotebook(JSON.parse(raw));
          if (recovered.id !== saved.id) throw new Error('Recovery belongs to a different notebook.');
          if (durableError || JSON.stringify(recovered) !== JSON.stringify(saved)) {
            draft = recovered;
            error = 'Recovered a separate unsaved draft. Download it before reloading to reconcile with saved content.' +
              (durableError ? ' ' + durableError : '');
          } else clear();
        } catch (cause) {
          writable = false;
          error = 'Saved content has not been overwritten. Recovery preserved. Download edits before reloading. ' + String(cause);
        }
      }
      function retain(next: FractionNotebook) {
        if (!writable || next.id !== saved.id) return;
        const encoded = JSON.stringify(next);
        // Do not overwrite a snapshot another owner installed after opening.
        if (access().getItem(active) !== raw) { writable = false; return; }
        if (active !== key && access().getItem(key) !== null) { writable = false; return; }
        access().setItem(key, encoded);
        if (active !== key) {
          try { access().removeItem(active); } catch { /* A newer copy is already safe. */ }
        }
        active = key; raw = encoded;
      }
      return { draft, error, retain, clear };
    }
  };
}

/** Every edit queues one revision. Saving, closing and changing notebooks
 * must follow edits made while an earlier write is still in flight. */
export function createDraftWriter(
  store: Pick<Awaited<ReturnType<typeof openFractionDraft>>, 'save'> | undefined,
  recovery: { retain(draft: FractionNotebook): void; clear(): void },
  initialError: string | undefined,
  report: (message: string) => void
) {
  let pending = Promise.resolve();
  let failure = initialError ?? (store ? undefined : 'Persistent storage is unavailable. Download JSON to retain this draft.');
  function enqueue(basis: number, draft: FractionNotebook) {
    try { recovery.retain(draft); } catch { /* IndexedDB can still succeed when session storage is full. */ }
    const write: Promise<void> = pending.then(async () => {
      if (!store || failure) return;
      await store.save(basis, draft);
      if (pending === write) recovery.clear();
    }).catch(error => {
      failure = String(error) || 'Save failed. Download JSON to retain this draft.';
      report(failure);
    });
    pending = write;
  }
  async function requireSaved() {
    let observed: Promise<void>;
    do { observed = pending; await observed; } while (pending !== observed);
    if (failure) throw new Error(failure);
  }
  return { enqueue, requireSaved, get pending() { return pending; }, get error() { return failure; } };
}
