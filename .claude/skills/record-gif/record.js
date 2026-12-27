// Records a page of the game as a GIF. See SKILL.md for how to use it.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { encodeGif } from './gif.js';

const FPS = 25;
/** Frames shown on the sheet for checking a recording. */
const SHEET_FRAMES = 8;

const { values } = parseArgs({
  options: {
    page: { type: 'string', default: '/' },
    out: { type: 'string', default: 'test-results/recording.gif' },
    seconds: { type: 'string', default: '4' },
    size: { type: 'string', default: '900x600' },
    crop: { type: 'string' },
    scene: { type: 'string' },
    server: { type: 'string' },
  },
});
const [width = 0, height = 0] = values.size.split('x').map(Number);
const [left = 0, top = 0, cropWidth = width, cropHeight = height] =
  values.crop?.split(',').map(Number) ?? [];
const frameCount = Math.round(Number(values.seconds) * FPS);
if (![width, height, left, top, cropWidth, cropHeight, frameCount].every(Number.isInteger)) {
  throw new Error('Use --size 900x600, --crop left,top,width,height and --seconds 4');
}
if (left + cropWidth > width || top + cropHeight > height) {
  throw new Error('The crop does not fit in the size');
}

/** Replaces the page's clock, so that recording is smooth and comes out the same every time. */
function controlTime() {
  let now = 1000;
  let waiting = new Map();
  let nextId = 1;
  Date.now = () => 1;
  performance.now = () => now;
  window.requestAnimationFrame = (callback) => {
    waiting.set(nextId, callback);
    return nextId++;
  };
  window.cancelAnimationFrame = (id) => waiting.delete(id);
  const tick = (milliseconds) => {
    now += milliseconds;
    const due = waiting;
    waiting = new Map();
    for (const callback of due.values()) callback(now);
  };
  window.recorder = {
    advance(seconds) {
      for (let i = 0; i < Math.round(seconds * 50); i++) tick(20);
    },
    /** Draws the next frame and returns its pixels, zipped, as base64. */
    async capture(seconds, x, y, w, h) {
      tick(seconds * 500);
      tick(seconds * 500);
      const context = new OffscreenCanvas(w, h).getContext('2d');
      // The game puts its canvas inside #game. In the Playground, #game is the canvas, and #film covers it
      // while a film plays. Between games, the map's is.
      const canvas =
        document.querySelector('#film:not([hidden])') ??
        document.querySelector('canvas#game, #game canvas, #menu canvas');
      context.drawImage(canvas, x, y, w, h, 0, 0, w, h);
      const { data } = context.getImageData(0, 0, w, h);
      const zipped = new Blob([data]).stream().pipeThrough(new CompressionStream('gzip'));
      const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
      let text = '';
      for (const byte of bytes) text += String.fromCharCode(byte);
      return btoa(text);
    },
  };
}

/** Reads the GIF back and lays some of its frames side by side. */
async function drawSheet(gif, shown) {
  const data = Uint8Array.from(atob(gif), (c) => c.charCodeAt(0));
  const decoder = new ImageDecoder({ data, type: 'image/gif' });
  await decoder.tracks.ready;
  const count = decoder.tracks.selectedTrack.frameCount;
  const sheet = document.createElement('canvas');
  const context = sheet.getContext('2d');
  for (let i = 0; i < shown; i++) {
    const frameIndex = Math.floor((i / shown) * count);
    const { image } = await decoder.decode({ frameIndex });
    const w = 375;
    const h = Math.round((w * image.displayHeight) / image.displayWidth);
    if (i === 0) {
      sheet.width = w * 4;
      sheet.height = h * Math.ceil(shown / 4);
    }
    context.drawImage(image, (i % 4) * w, Math.floor(i / 4) * h, w, h);
  }
  return { count, png: sheet.toDataURL().split(',')[1] };
}

const server = values.server ? null : await createServer({ server: { port: 5190 } });
await server?.listen();
const browser = await chromium.launch();
try {
  const base = values.server ?? server?.resolvedUrls?.local[0];
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(controlTime);
  await page.goto(new URL(values.page, base).href);
  // The canvas gets its size from an observer, which runs in real time.
  await page.waitForTimeout(300);
  const advance = (seconds) => page.evaluate((s) => window.recorder.advance(s), seconds);
  await advance(0.1);
  if (values.scene) {
    const { default: scene } = await import(pathToFileURL(resolve(values.scene)).href);
    await scene(page, advance);
  }

  const frames = [];
  for (let i = 0; i < frameCount; i++) {
    const zipped = await page.evaluate(
      (args) => window.recorder.capture(...args),
      [1 / FPS, left, top, cropWidth, cropHeight],
    );
    frames.push(gunzipSync(Buffer.from(zipped, 'base64')));
  }
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, encodeGif(frames, cropWidth, cropHeight, 100 / FPS));

  const gif = readFileSync(values.out);
  const sheetFile = values.out.replace(/(\.gif)?$/, '-sheet.png');
  const { count, png } = await page.evaluate(
    ([draw, data, shown]) => new Function(`return (${draw})`)()(data, shown),
    [drawSheet.toString(), gif.toString('base64'), SHEET_FRAMES],
  );
  writeFileSync(sheetFile, Buffer.from(png, 'base64'));
  console.log(`${values.out}: ${count} frames, ${(gif.length / 1e6).toFixed(2)} MB`);
  console.log(`${sheetFile}: look at this to check it`);
  if (errors.length > 0) throw new Error(`The page had errors: ${errors.join('; ')}`);
} finally {
  await browser.close();
  await server?.close();
}
