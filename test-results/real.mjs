import { chromium } from '@playwright/test';
import { createServer } from 'vite';
const s = await createServer({ server: { port: 5189 }, logLevel: 'error' }); await s.listen();
const b = await chromium.launch({ args: ['--use-angle=d3d11'] });
await Promise.all(['a', 'b', 'c'].map(async (l) => {
  const p = await b.newPage(); const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  await p.goto(`${s.resolvedUrls.local[0]}?look=${l}`);
  await p.getByRole('button', { name: 'Start', exact: true }).click({ timeout: 15000 });
  await p.keyboard.press('Enter'); await p.waitForTimeout(4000);
  console.log('real game', l, await p.locator('#lives').textContent(), 'lives, errors:', errors.length, errors[0] ?? '');
}));
await b.close(); await s.close();
