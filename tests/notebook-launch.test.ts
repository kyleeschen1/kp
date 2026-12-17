import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { bindNotebookExit, workspaceFrames } from '../src/fraction-notebook/workspace.ts';
import { sourceBuffer } from '../src/fraction-notebook/editor.ts';
import { chatAccess, type ChatAuthoringSnapshot } from '../src/editor-chat/launcher.ts';

// Follow runtime imports and re-exports. Type references describe ports without
// fetching a tool. Browser tests separately cover dynamic imports at startup.
function staticImports(entry: string) {
  const found = new Set<string>();
  function visit(file: string) {
    if (found.has(file)) return;
    found.add(file);
    if (!file.endsWith('.ts')) return;
    const source = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest);
    for (const statement of source.statements) {
      if (ts.isImportDeclaration(statement)) {
        if (statement.importClause?.isTypeOnly) continue;
      } else if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) continue;
      const specifier = statement.moduleSpecifier;
      if (!specifier || !ts.isStringLiteral(specifier)) continue;
      const name = specifier.text;
      if (name.startsWith('.')) visit(join(dirname(file), name));
      else found.add(name);
    }
  }
  visit(entry);
  return found;
}

test('the notebook can offer chat without importing the panel or Markdown editors', () => {
  const imports = staticImports('src/fraction-notebook/app.ts');
  assert.ok(imports.has('src/editor-chat/launcher.ts'));
  for (const file of imports) assert.doesNotMatch(file, /^(src\/editor-chat\/(?!launcher\.ts$)|markdown-it|prosemirror-markdown)/);
  assert.ok(staticImports('src/editor-chat/panel.ts').has('markdown-it'));
});

const snapshot: ChatAuthoringSnapshot = { phase: 'ready', branchId: 'main', threadId: 't', messages: [] };
function fixture() {
  const log: string[] = [];
  const access = chatAccess(async () => {
    log.push('import');
    return publish => {
      log.push('mount');
      return {
        open() { log.push('open'); publish(snapshot); },
        snapshot: () => snapshot,
        stageDraft(text) { log.push(text); },
        capture: () => ({ valid: () => undefined, restore() { log.push('restore'); } }),
        dispose() { log.push('dispose'); }
      };
    };
  });
  return { access, log };
}

test('cold opens coalesce, early subscriptions work and reopening retains the same panel', async () => {
  const { access, log } = fixture();
  const unsubscribe = access.subscribe(value => log.push(value.branchId));
  assert.equal(access.snapshot(), undefined);
  assert.equal(access.capture(), undefined);
  const expected = { branchId: 'main', threadId: 't' };
  assert.throws(() => access.stageDraft('premature', expected), /connect/);
  assert.deepEqual(log, []);
  const first = access.open();
  assert.ok(first);
  assert.equal(access.open(), first);
  await first;
  assert.equal(access.snapshot(), snapshot);
  unsubscribe();
  access.open();
  access.stageDraft('request', expected);
  access.capture()?.restore();
  access.dispose(); access.dispose();
  assert.deepEqual(log, ['import', 'mount', 'open', 'main', 'open', 'request', 'restore', 'dispose']);
  assert.throws(() => access.open(), /closed/);
  assert.equal(access.snapshot(), undefined);
});

test('disposal before chat finishes loading prevents a detached mount', async () => {
  const { access, log } = fixture();
  const first = access.open();
  access.dispose(); await first;
  assert.deepEqual(log, ['import']);
});

test('a failed import does not lock the launcher', async () => {
  let attempts = 0;
  const access = chatAccess(async () => { throw new Error('unavailable ' + ++attempts); });
  for (const i of [1, 2]) {
    const opening = access.open();
    assert.ok(opening);
    await assert.rejects(opening, new RegExp('unavailable ' + i));
  }
  access.dispose();
});

test('the closed notebook source path does not pull in the JSON editor', () => {
  const imports = staticImports('src/fraction-notebook/app.ts');
  assert.ok(imports.has('src/fraction-notebook/editor.ts'));
  for (const file of imports) assert.doesNotMatch(file, /source-editor\.ts$|^@(codemirror|replit|lezer)\//);
  assert.ok(staticImports('src/fraction-notebook/source-editor.ts').has('@codemirror/lang-json'));
});

test('closing, reopening and disposal invalidate late source editor mounts', async () => {
  const buffer = sourceBuffer(), mounts: string[] = [];
  let value = 'old';
  const load = async () => () => {
    mounts.push(value);
    return { focus() {}, numbers() {}, toggleMode() {}, update() {}, modeAt() { return undefined; },
      destroy() { mounts.push('destroyed'); } };
  };
  const first = buffer.acquire(load);
  buffer.cancel();
  const second = buffer.acquire(load);
  value = 'latest';
  assert.equal(await first, undefined);
  const current = await second;
  assert.ok(current);
  buffer.cancel();
  assert.equal(await buffer.acquire(load), current);
  buffer.destroy(); buffer.destroy();
  assert.equal(await buffer.acquire(load), undefined);
  const other = sourceBuffer(), pending = other.acquire(load);
  other.destroy();
  assert.equal(await pending, undefined);
  assert.deepEqual(mounts, ['latest', 'destroyed']);
});

test('failed source requests are retryable and dismissed failures stay silent', async () => {
  const buffer = sourceBuffer();
  const fail = async () => { throw new Error('offline'); };
  await assert.rejects(buffer.acquire(fail), /offline/);
  const retry = buffer.acquire(fail);
  buffer.cancel();
  assert.equal(await retry, undefined);
  buffer.destroy();
});

test('a cached page can return, and a permanent exit or hot replacement cleans up once', () => {
  for (const hotFirst of [false, true]) {
    const target = new EventTarget(), calls: string[] = [];
    const exit = bindNotebookExit(target, [
      () => { calls.push('commands'); exit(); },
      () => calls.push('editor'), () => calls.push('store')
    ]);
    const hide = (persisted: boolean) => target.dispatchEvent(Object.assign(new Event('pagehide'), { persisted }));
    hide(true);
    assert.deepEqual(calls, []);
    if (hotFirst) exit();
    hide(false); exit(); hide(false);
    assert.deepEqual(calls, ['commands', 'editor', 'store']);
  }
});

test('one broken child cannot prevent closing the remaining owners', () => {
  let closed = 0;
  const exit = bindNotebookExit(new EventTarget(), [
    () => { throw new Error('child'); }, () => { closed++; }
  ]);
  assert.throws(exit, AggregateError);
  exit(); assert.equal(closed, 1);
});

test('a synchronous refresh replaces a pending frame, even for frame id zero', () => {
  let count = 0, paints = 0;
  const callbacks = new Map<number, FrameRequestCallback>();
  const frames = workspaceFrames(() => paints++, {
    requestAnimationFrame(fn) { callbacks.set(count, fn); return count++; },
    cancelAnimationFrame(id) { callbacks.delete(id); }
  });
  frames.schedule(); frames.schedule();
  assert.equal(callbacks.size, 1);
  frames.refresh();
  assert.equal(callbacks.size, 0); assert.equal(paints, 1);
  frames.schedule();
  const pending = callbacks.get(1)!;
  frames.dispose(); frames.refresh(); frames.schedule(); pending(0);
  assert.equal(callbacks.size, 0); assert.equal(paints, 1);
});

test('published notebook and reusable geometry can load without authoring tools', () => {
  for (const entry of [
    'src/notebook/reader-entry.ts', 'src/projection-explanation/model.ts',
    'src/composition-explanation/model.ts', 'src/fraction-notebook/admitted-runtime.ts'
  ]) {
    const graph = staticImports(entry);
    for (const file of graph) {
      assert.doesNotMatch(file, /^(?:src\/(?:editor-chat\/|notebook\/editor|fraction-notebook\/(?:app|editor|schema|workspace)\.ts)|prosemirror-|@(?:codemirror|replit|lezer)\/|server\/)/,
        `${entry} imports authoring code through ${file}`);
    }
  }
});
