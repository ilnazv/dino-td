import { expect, type Page, test } from '@playwright/test';
import { chipIce } from '../../src/audio/dinoMoves';
import { waitForGame } from './helpers/game';
import { listen } from './helpers/sound';

/** Where a tower beside the road of the level stands on the screen. */
const TOWER = { x: 659, y: 319 };

/** How often ice was heard to crack. No other sound is as long. */
const cracks = (page: Page) =>
  page.evaluate(
    (length) => window.effects.filter((each) => Math.abs(each - length) < 0.002).length,
    chipIce.seconds,
  );

/** Waits until a tenth of a second of sound has been played, as cracks at nearly the same moment are heard as one. */
async function passSound(page: Page): Promise<void> {
  const now = () =>
    page.evaluate(() => Math.max(...window.heard.map((h) => h.context.currentTime)));
  const start = await now();
  await expect.poll(now).toBeGreaterThan(start + 0.1);
}

test('three clicks break the ice around a tower, and the next one selects it', async ({ page }) => {
  // The sounds are worked out first, which takes long on a busy computer.
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await listen(page);
  // The test lets the time run, five pictures for each second. Otherwise the ice melts between two clicks on a slow computer.
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  await page.goto('/beta/?level=frozen-trial');
  await waitForGame(page);
  await expect
    .poll(() => page.evaluate(() => window.effectsReady), { timeout: 180_000 })
    .toBe(true);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));

  const panel = page.locator('#tower-panel');
  const click = async () => {
    await page.mouse.click(TOWER.x, TOWER.y);
    await page.clock.runFor(400);
    await passSound(page);
  };
  await page.keyboard.press('1');
  await click();
  await click();
  await expect(panel).toBeVisible();
  await page.keyboard.press('Enter');
  // Clicks select it until the first dino has breathed on it.
  for (let i = 0; i < 60 && (await cracks(page)) === 0; i++) {
    await page.keyboard.press('Escape');
    await click();
  }
  expect(await cracks(page)).toBe(1);
  await expect(panel).toBeHidden();
  for (const count of [2, 3]) {
    await click();
    expect(await cracks(page)).toBe(count);
    await expect(panel).toBeHidden();
  }
  await click();
  await expect(panel).toBeVisible();
  expect(await cracks(page)).toBe(3);
  expect(errors).toEqual([]);
});
