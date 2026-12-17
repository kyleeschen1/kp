import type { Plugin } from 'vite';
import { resolve, posix } from 'node:path';
import { emptyChat } from '../src/editor-chat/protocol.ts';
import { ChatService } from '../server/chat/service.ts';
import { FileChatStore } from '../server/chat/store.ts';
import { CodexTransport } from '../server/chat/transport.ts';
import { chatHttp } from '../server/chat/http.ts';

export function kpViteChat(root: string): Plugin {
  let service: ChatService | undefined;
  return { name: 'kp-persistent-chat', apply: 'serve',
  async closeBundle() { await service?.close(); },
  configureServer(server) {
    // Private recovery is not a watched source asset: saving a draft must never
    // reload the editor or appear through Vite's static file server.
    const directory = resolve(root, '.kp/chat'); server.watcher.unwatch([directory, `${directory}/**`]);
    const executable = process.env['KP_CODEX_EXECUTABLE'] ?? '/opt/homebrew/bin/codex';
    // The managed test server can exercise real HTTP reads against an empty
    // session. Writes and native calls require an explicit mock peer.
    const owner = process.env['KP_ISOLATED_BROWSER_TEST'] === '1'
      ? isolatedBrowserChat(root)
      : new ChatService(new FileChatStore(directory), callbacks => new CodexTransport(executable, root, callbacks), root);
    service = owner;
    const handle = chatHttp(owner);
    server.middlewares.use((request, response, next) => {
      let path = request.url?.split('?')[0] ?? '';
      try { path = posix.normalize(decodeURIComponent(path).replaceAll('\\', '/')); }
      catch { response.writeHead(400).end('Invalid URL.'); return; }
      if (path === '/api/dev/chat') { void handle(request, response); return; }
      if (path.toLowerCase().includes('/.kp/chat')) { response.writeHead(403).end('Private chat storage.'); return; }
      next();
    });
    const close = () => { void owner.close(); };
    server.httpServer?.once('close', close);
    server.watcher.on('close', close);
  } };
}

export function isolatedBrowserChat(root: string) {
  const unavailable = (): never => { throw new Error('Chat interaction requires a test fixture.'); };
  return new ChatService({ load: async () => emptyChat(), save: unavailable, close: async () => {} }, unavailable, root);
}
