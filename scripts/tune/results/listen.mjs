import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const names = { original: 'Original', first: 'First mix', clean: 'Clean mix', bright: 'Brighter' };
const [left = 'clean', right = 'bright', port = '5439'] = process.argv.slice(2);
if (!Object.hasOwn(names, left) || !Object.hasOwn(names, right))
  throw Error('Choose original, first, clean or bright.');
const page = (await readFile(new URL('player.html', import.meta.url), 'utf8'))
  .replaceAll('{{left}}', names[left])
  .replaceAll('{{right}}', names[right]);
async function read(path) {
  if (path === '/') return Buffer.from(page);
  if (path === '/calm.wav') return readFile('tunes/finale-calm.wav');
  const match = /^\/(win|lose)-([ab])\.wav$/.exec(path);
  if (!match) throw Error('Missing');
  const version = match[2] === 'a' ? left : right;
  return readFile(`tunes/results/${match[1]}-${version}.wav`);
}
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405).end();
    return;
  }
  try {
    const body = await read(req.url);
    res.writeHead(200, {
      'Content-Type': req.url === '/' ? 'text/html; charset=utf-8' : 'audio/wav',
      'Content-Length': body.length,
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    res.writeHead(404).end();
  }
}).listen(Number(port), '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/`));
