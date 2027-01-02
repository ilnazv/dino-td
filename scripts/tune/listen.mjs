import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const finale = process.argv.includes('--finale');
const long = process.argv.includes('--extended');
const full = process.argv.includes('--full');
const rich = process.argv.includes('--rich');
const trail = process.argv.includes('--trail');
const html = finale
  ? 'finale.html'
  : long
    ? 'extended.html'
    : rich
      ? 'rich.html'
      : trail
        ? 'level-theme.html'
        : full
          ? 'full.html'
          : 'themes.html';
const port = finale ? 5436 : long ? 5435 : rich ? 5434 : trail ? 5433 : full ? 5432 : 5431;
const audio = '../../tunes/';
const allowed =
  /^\/(finale|extended|giants|dawn|trail|watch|map|track|rich|level)-(calm|wave|danger)\.wav$/;
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const page = req.url === '/';
  if ((req.method !== 'GET' && req.method !== 'HEAD') || (!page && !allowed.test(req.url))) {
    res.writeHead(404).end();
    return;
  }
  try {
    const body = await readFile(new URL(page ? html : audio + req.url.slice(1), import.meta.url));
    res.writeHead(200, {
      'Content-Type': page ? 'text/html; charset=utf-8' : 'audio/wav',
      'Content-Length': body.length,
    });
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
