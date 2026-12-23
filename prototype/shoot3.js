// Renders the cards of a page at the same time, one browser page each, and lays them side by side.
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const [, , name, out, count, title] = process.argv;
const server = await createServer({ server: { port: 5195 } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
try {
  const cards = await Promise.all(Array.from({ length: Number(count) }, async (_, i) => {
    const page = await (await browser.newContext({ viewport: { width: 900, height: 2000 } })).newPage();
    page.on('pageerror', (e) => console.log('ERROR', e.message));
    await page.goto(`http://localhost:5195/prototype/${name}?part=${i}`);
    await page.waitForFunction(() => window.report, null, { timeout: 90000 });
    const shot = (await page.locator('.card').screenshot()).toString('base64');
    await page.close();
    return shot;
  }));
  const page = await browser.newPage({ viewport: { width: 2500, height: 1000 } });
  await page.setContent(`<body style="margin:0;padding:24px;background:#f4efe3;color:#33291c;width:max-content"><h1 style="margin:0 0 16px;font:700 34px 'Segoe UI'">${title}</h1><div style="display:grid;grid-template-columns:repeat(3,auto);gap:24px;align-items:start">${cards.map((c) => `<img src="data:image/png;base64,${c}">`).join('')}</div>`, { waitUntil: 'load' });
  await page.locator('body').screenshot({ path: 'prototype/out/' + out });
} finally { await browser.close(); await server.close(); }
