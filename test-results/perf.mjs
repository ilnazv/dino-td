import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const s = await createServer({ server: { port: 5188 }, logLevel: 'error' }); await s.listen();
const b = await chromium.launch(); // draws on the processor
for (const look of ['', 'a', 'b', 'c']) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
  await p.goto(`${s.resolvedUrls.local[0]}shot.html?level=0&seconds=0.04&look=${look}`);
  await p.waitForFunction(() => window.ready, null, { timeout: 25000 }).catch((e) => console.log(e.message));
  const ms = await p.evaluate(async () => { const t = []; let last = performance.now(); for (let i = 0; i < 25; i++) { await new Promise(requestAnimationFrame); const n = performance.now(); t.push(n - last); last = n; } return t.sort((x, y) => x - y)[12]; });
  console.log('no graphics card, look', look || 'now', ms.toFixed(0), 'ms a frame');
  await p.close();
}
await b.close(); await s.close();
