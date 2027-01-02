import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

createServer(async (req, res) => {
  const path = req.url;
  const file =
    path === '/'
      ? 'index.html'
      : /^\/(throwSpear|throwStone|hit|crash|volley|battle)-[abcde]\.wav$/.test(path)
        ? `../../../tunes/towers${path}`
        : null;
  if (!file || !['GET', 'HEAD'].includes(req.method)) return res.writeHead(404).end();
  try {
    const data = await readFile(new URL(file, import.meta.url));
    res.writeHead(200, {
      'Content-Type': file === 'index.html' ? 'text/html; charset=utf-8' : 'audio/wav',
      'Content-Length': data.length,
      'Cache-Control': 'no-store',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(5442, '127.0.0.1', () => console.log('http://127.0.0.1:5442/'));
