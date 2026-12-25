import { expect, type Page, test } from '@playwright/test';
import { startGame, waitForGame } from './helpers/game';

declare global {
  interface Window {
    /** Everything that makes sound on the page, with a meter on what reaches the speakers. */
    heard: { context: AudioContext; meter: AnalyserNode }[];
    /** The lengths in seconds of the tunes started so far. */
    started: number[];
  }
}

/** Listens to what the page plays. */
async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.heard = [];
    window.started = [];
    const connect = AudioNode.prototype.connect as (to: AudioNode) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      if (to === this.context.destination) {
        const context = this.context as AudioContext;
        const meter = context.createAnalyser();
        connect.call(this, meter);
        window.heard.push({ context, meter });
      }
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (...when) {
      window.started.push(this.loop ? (this.buffer?.duration ?? 0) : 0);
      start.apply(this, when);
    };
  });
}

/** The loudest sample of the last moment. */
const loudness = (page: Page) =>
  page.evaluate(() => {
    const samples = new Float32Array(2048);
    window.heard[0]?.meter.getFloatTimeDomainData(samples);
    return Math.max(...samples.map(Math.abs));
  });
const state = (page: Page) => page.evaluate(() => window.heard[0]?.context.state);
const expectSound = (page: Page) => expect.poll(() => loudness(page)).toBeGreaterThan(0.005);
const expectSilence = (page: Page) => expect.poll(() => loudness(page)).toBeLessThan(0.0001);

test('music starts with the first click, and changes between the map and a level', async ({
  page,
}) => {
  await listen(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: /1\. Valley/ })).toBeVisible();
  expect(await page.evaluate(() => window.heard.length)).toBe(0);

  await page.getByRole('heading', { name: 'Dino TD' }).click({ force: true });
  await expectSound(page);
  expect(await page.evaluate(() => window.started.length)).toBe(1);

  await page.getByRole('button', { name: /1\. Valley/ }).click();
  await waitForGame(page);
  await expect.poll(() => page.evaluate(() => window.started.length)).toBe(2);
  // Starting the level again does not start its music again.
  await page.getByRole('button', { name: 'Restart' }).click();
  await page.getByRole('button', { name: 'Level map' }).click();
  await expect.poll(() => page.evaluate(() => window.started.length)).toBe(3);
  const [map, level, mapAgain] = await page.evaluate(() => window.started);
  expect(mapAgain).toBe(map);
  expect(level).not.toBe(map);
  await expectSound(page);
});

test('the player can mute the music and set its volume, also for the next visit', async ({
  page,
}) => {
  await listen(page);
  await startGame(page);
  await expectSound(page);
  await page.getByRole('button', { name: 'Mute' }).click();
  await expectSilence(page);

  await page.reload();
  const slider = page.getByRole('slider', { name: 'Volume' });
  await expect(slider).toHaveValue('0');
  await page.getByRole('button', { name: 'Sound on' }).click();
  await expect(slider).toHaveValue('70');
  await expectSound(page);

  await slider.fill('40');
  await page.reload();
  await expect(slider).toHaveValue('40');
  await expect(page.getByRole('button', { name: 'Mute' })).toBeVisible();
});

test('music stops while the page is hidden', async ({ page }) => {
  await listen(page);
  await startGame(page);
  await expect.poll(() => state(page)).toBe('running');
  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  await hide(true);
  await expect.poll(() => state(page)).toBe('suspended');
  await hide(false);
  await expect.poll(() => state(page)).toBe('running');
});
