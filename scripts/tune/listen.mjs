import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const full = process.argv.includes('--full');
const port = full ? 5432 : 5431;
const audio = '../../tunes/';
const allowed = /^\/(giants|dawn|trail|watch|map)-calm\.wav$/;
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const page = req.url === '/';
  if ((req.method !== 'GET' && req.method !== 'HEAD') || (!page && !allowed.test(req.url))) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(
      new URL(
        page ? (full ? 'full.html' : 'themes.html') : audio + req.url.slice(1),
        import.meta.url,
      ),
    );
    res.writeHead(200, {
      'Content-Type': page ? 'text/html; charset=utf-8' : 'audio/wav',
      'Content-Length': body.length,
    });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
