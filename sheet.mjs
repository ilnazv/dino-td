// node sheet.mjs out cols width name name ... (several sheets split by --)
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const jobs = process.argv.slice(2).join(' ').split(' -- ').map((j) => j.split(' '));
const b = await chromium.launch();
await Promise.all(jobs.map(async ([out, cols, w, ...names]) => {
  const p = await b.newPage({ viewport: { width: cols * w, height: 400 } });
  await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px)">${names.map((n) => `<img style="width:${w}px;display:block" src="data:image/jpeg;base64,${readFileSync(`shots/${n}.jpg`).toString('base64')}">`).join('')}`);
  await p.waitForFunction(() => [...document.images].every((i) => i.complete));
  await p.screenshot({ path: `shots/${out}.jpg`, quality: 88, type: 'jpeg', fullPage: true });
}));
await b.close();
