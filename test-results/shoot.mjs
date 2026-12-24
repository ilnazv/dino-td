// node test-results/shoot.mjs <tag:query>... -- <level ids>
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const args = process.argv.slice(2);
const cut = args.indexOf('--');
const shots = args.slice(0, cut).flatMap((s) => args.slice(cut + 1).map((id) => [...s.split(':'), id]));
const names = { valley: 0, horseshoe: 1, switchback: 2, crossing: 3, spiral: 4 };
const port = 5200 + (process.pid % 500);
const s = await createServer({ server: { port }, logLevel: 'error' });
await s.listen();
const base = s.resolvedUrls.local[0];
const b = await chromium.launch({ args: ['--use-angle=d3d11'] });
const take = async ([tag, query, id]) => {
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  try {
    const failed = new Promise((_, no) => p.on('pageerror', (e) => no(e)));
    p.on('console', (m) => m.text().startsWith('STAT') && console.log(tag, m.text()));
    await p.goto(`${base}shot.html?level=${names[id]}&${query}`);
    await Promise.race([failed, p.waitForFunction(() => window.ready, null, { timeout: 25000 })]);
    await p.screenshot({ path: `test-results/${tag}-${id}.png` });
  } catch (e) { console.log('FAILED', tag, id, e.message.split('\n')[0]); }
  await p.close();
};
// Two at a time, so that load times stay meaningful.
const worker = async () => { for (let n = shots.shift(); n; n = shots.shift()) await take(n); };
await Promise.all([worker(), worker()]);
await b.close(); await s.close();
