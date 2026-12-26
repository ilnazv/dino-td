// node shoot.mjs name:query ...
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const s = await createServer({ server: { port: 5300 + (process.pid % 400) }, logLevel: 'error' });
await s.listen();
const base = s.resolvedUrls.local[0];
const b = await chromium.launch({ args: ['--use-angle=d3d11'] });
const jobs = process.argv.slice(2);
const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) {
  const [name, query, size = '1600x900', page = 'shot.html'] = j.split(':');
  const [width, height] = size.split('x').map(Number);
  const p = await b.newPage({ viewport: { width, height } });
  let bad = ''; p.on('pageerror', (e) => { bad += e.message + '\n'; }); p.on('console', (m) => { if (m.type() === 'error') bad += m.text() + '\n'; else if (m.text().startsWith('STAT')) console.log(m.text()); });
  try { const broke = new Promise((_, no) => p.on('pageerror', no)); broke.catch(() => {}); await p.goto(`${base}${page}?${query}`); await Promise.race([broke, p.waitForFunction(() => window.ready, null, { timeout: 25000 })]); await p.screenshot({ path: `shots/${name}.jpg`, type: 'jpeg', quality: 88 }); console.log('ok', name); } catch (e) { console.log('FAILED', name, e.message.split('\n')[0]); }
  if (bad) console.log(name, bad.slice(0, 600)); await p.close(); } };
await Promise.all([work(), work(), work(), work()]);
await b.close(); await s.close();
