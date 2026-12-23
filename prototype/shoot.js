import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const server = await createServer({ server: { port: 5195 } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1950 } });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  for (const n of process.argv.slice(2)) {
    await page.goto(`http://localhost:5195/prototype/index.html?level=${n}`);
    await page.waitForFunction(() => window.report, null, { timeout: 90000 });
    await page.locator('body').screenshot({ path: `prototype/out/step1-level${n}.png` });
    console.log(n, JSON.stringify(await page.evaluate(() => window.report), null, 1));
  }
} finally { await browser.close(); await server.close(); }
