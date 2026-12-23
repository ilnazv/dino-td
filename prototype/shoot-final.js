import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const server = await createServer({ server: { port: 5195 } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
try {
  await Promise.all([0, 1, 2, 3, 4].map(async (i) => {
    const page = await (await browser.newContext({ viewport: { width: 1560, height: 1700 } })).newPage();
    page.on('pageerror', (e) => console.log('ERROR', i + 1, e.message));
    await page.goto(`http://localhost:5195/prototype/final.html?part=${i}`);
    await page.waitForFunction(() => window.report, null, { timeout: 90000 });
    await page.locator('.card').screenshot({ path: `prototype/out/final-level${i + 1}.png` });
    console.log(`level ${i + 1}:`, (await page.evaluate(() => window.report)).join('; ') || 'nothing hidden');
  }));
} finally { await browser.close(); await server.close(); }
