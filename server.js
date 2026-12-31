import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { handle } from './api/voice.js';
import config from './vercel.json' with { type: 'json' };

const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml' };
const port = Number(process.env.PORT) || 3000;
createServer(async (req, res) => {
  for (const { key, value } of config.headers[0].headers) res.setHeader(key, value);
  try {
    const host = req.headers.host || 'localhost';
    const url = new URL(req.url, 'http://' + host);
    if (url.pathname === '/api/voice') {
      const ctrl = new AbortController();
      res.on('close', () => { if (!res.writableFinished) ctrl.abort(); });
      const request = new Request(url, {
        method: req.method, headers: req.headers, signal: ctrl.signal,
        body: req.method === 'POST' ? req : undefined, duplex: 'half'
      });
      const reply = await handle(request);
      res.writeHead(reply.status, Object.fromEntries(reply.headers));
      Readable.fromWeb(reply.body).on('error', () => res.destroy()).pipe(res);
      return;
    }
    const name = url.pathname === '/' || /^\/join\/[\w.-]+\/?$/.test(url.pathname) ? 'index.html' : url.pathname.slice(1);
    if (!/^[a-z0-9-]+\.(js|css|html|svg)$/.test(name)) throw Error();
    const contents = await readFile(new URL('./public/' + name, import.meta.url));
    res.setHeader('Content-Type', types[name.split('.').pop()] + '; charset=utf-8');
    res.end(contents);
  } catch {
    if (!res.headersSent) res.writeHead(404);
    res.end();
  }
}).listen(port, '127.0.0.1', () => console.log('SRU Buddy is ready at http://localhost:' + port));
