import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const [, , page_, out, width = '2400', port = '5195'] = process.argv;
const server = await createServer({ server: { port: Number(port) } });
await server.listen();
const browser = await chromium.launch({ args: ['--use-angle=d3d11'] });
try {
  const page = await browser.newPage({ viewport: { width: Number(width), height: 1000 } });
  page.on('pageerror', (e) => console.log('ERROR', e.message));
  await page.goto(`http://localhost:${port}/prototype/${page_}`);
  await page.waitForFunction(() => window.report, null, { timeout: 60000 });
  await page.locator('body').screenshot({ path: `prototype/out/${out}` });
} finally { await browser.close(); await server.close(); }
