interface CoordinateResource {
  readonly id: string;
  readonly draft: readonly string[];
  readonly admitted: readonly string[];
}

/** Each view reads the current draft and the last admitted geometry together.
 * Revision numbers can be reused after undo, so compare the admitted tuple. */
export function coordinateRuntime<R extends CoordinateResource, Source>(
  initial: readonly R[],
  policy: {
    read(value: unknown): readonly R[];
    valid(draft: R['draft']): boolean;
    prepare(admitted: R['admitted'], id: string): Source;
    closed: string;
    missing: string;
  }
) {
  const index = (value: readonly R[]) => new Map<string, R>(policy.read(value).map(r => [r.id, r]));
  let resources = index(initial), disposed = false, compilations = 0;
  const cache = new Map<string, { key: string; source: Source }>();
  const active = () => { if (disposed) throw new Error(policy.closed); };
  return {
    update(next: readonly R[]) {
      active();
      // Validate all identities before evicting anything from the previous state.
      resources = index(next);
      for (const id of cache.keys()) if (!resources.has(id)) cache.delete(id);
    },
    read(id: string) {
      active();
      const resource = resources.get(id);
      if (!resource) throw new Error(policy.missing);
      const key = JSON.stringify(resource.admitted);
      let sample = cache.get(id);
      if (!sample || sample.key !== key) {
        sample = { key, source: policy.prepare(resource.admitted, id) };
        cache.set(id, sample);
        compilations++;
      }
      return { resource, source: sample.source, valid: policy.valid(resource.draft) };
    },
    inspect: () => ({ compilations, cached: cache.size, disposed }),
    dispose() { disposed = true; cache.clear(); resources.clear(); }
  };
}
