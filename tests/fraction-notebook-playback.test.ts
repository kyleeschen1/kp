import test from 'node:test';
import assert from 'node:assert/strict';
import { explanationPlayback } from '../src/fraction-notebook/explanation-playback.ts';
import { createProjectionRuntime } from '../src/fraction-notebook/projection-runtime.ts';
import { createCompositionRuntime } from '../src/fraction-notebook/composition-runtime.ts';
import { createProjectionResource, editProjectionResource } from '../src/projection-explanation/resource.ts';
import { createCompositionResource } from '../src/composition-explanation/resource.ts';

function fixture<Source>(options: { key?: string; data?: Map<string, string>; unavailable?: boolean } = {}) {
  const data = options.data ?? new Map<string, string>();
  const starts: number[] = [], updates: [Source, boolean][] = [], errors: string[] = [];
  const callbacks: ((value: number) => void)[] = [];
  let imports = 0, disposed = 0, visible = true, fail = false, position = 0;
  const owner = explanationPlayback<Source>(options.key ?? 'pane', async () => {
    imports++;
    if (fail) throw new Error('offline');
    return (initial, settle) => {
      starts.push(initial); callbacks.push(settle); position = initial;
      return {
        progress: () => position,
        update(source, valid) { updates.push([source, valid]); },
        dispose() { disposed++; settle(0); }
      };
    };
  }, () => visible, error => errors.push(error), () => {
    if (options.unavailable) throw new Error('storage blocked');
    return { getItem: key => data.get(key) ?? null, setItem(key, value) { data.set(key, value); } };
  });
  return { ...owner, starts, updates, errors, callbacks, data, counts: () => [imports, disposed],
    seek(p: number) { position = p; callbacks.at(-1)?.(p); },
    hide(value: boolean) { visible = !value; }, offline(value: boolean) { fail = value; } };
}

test('one import admits only the latest projection, including undo to identical geometry', async () => {
  const resource = createProjectionResource(), runtime = createProjectionRuntime([resource]);
  const first = runtime.read(resource.id);
  runtime.update([editProjectionResource(resource, 0, '-')]);
  const invalid = runtime.read(resource.id);
  assert.equal(invalid.source, first.source);
  const view = fixture<typeof first.source>();
  await Promise.all([view.show(first), view.show(invalid), view.show(first)]);
  assert.deepEqual(view.counts(), [1, 0]);
  assert.deepEqual(view.updates, [[first.source, true]]);
  await view.show(first);
  await Promise.all([view.show(invalid), view.show(first)]);
  assert.deepEqual(view.updates.map(([, valid]) => valid), [true, false, true]);
  view.dispose(); view.dispose(); runtime.dispose();
  assert.deepEqual(view.counts(), [1, 1]);
});

test('fold, removal, failure and retry cannot mount an obsolete composition player', async () => {
  const resource = createCompositionResource(), runtime = createCompositionRuntime([resource]);
  const frame = runtime.read(resource.id), view = fixture<typeof frame.source>();
  const loading = view.show(frame);
  view.hide(true);
  await view.show(frame); await loading;
  assert.deepEqual(view.starts, []);
  view.hide(false); view.offline(true); await view.show(frame);
  assert.match(view.errors[0]!, /offline/);
  view.offline(false); await view.show(frame); view.seek(0.7);
  view.hide(true); await view.show(frame);
  view.hide(false); await view.show(frame);
  view.callbacks[0]!(0.1);
  assert.equal(JSON.parse(view.data.get('pane')!).progress, 0.7);
  assert.deepEqual(view.starts, [0, 0.7]);
  view.stop();
  const reopening = view.show(frame);
  view.dispose(); await reopening; await view.show(frame);
  assert.deepEqual(view.counts(), [5, 2]);
  runtime.dispose();
});

test('positions belong to the pane, occurrence and admitted values, even without storage', async () => {
  const frame = { source: 'A', valid: true, resource: { admitted: ['4'] } };
  const data = new Map<string, string>();
  for (const value of ['{', 'null', ...[-1, 2, '0.3'].map(progress => JSON.stringify({ pin: '["4"]', progress }))]) {
    data.set('pane', value);
    const view = fixture<string>({ data });
    await view.show(frame);
    assert.deepEqual(view.starts, [0]); view.dispose();
  }
  for (const unavailable of [false, true]) {
    data.clear();
    const view = fixture<string>({ data, unavailable });
    await view.show(frame); view.seek(0.5); view.stop();
    await view.show(frame); view.stop();
    const other = fixture<string>({ data, key: 'reader', unavailable });
    await other.show(frame); other.dispose();
    assert.deepEqual(other.starts, [0]);
    const reload = fixture<string>({ data, unavailable });
    await reload.show(frame);
    assert.deepEqual(reload.starts, [unavailable ? 0 : 0.5]); reload.dispose();
    await view.show({ ...frame, source: 'B', resource: { admitted: ['5'] } });
    assert.deepEqual(view.starts, [0, 0.5, 0]);
    assert.deepEqual(view.errors, []); view.dispose();
  }
});
