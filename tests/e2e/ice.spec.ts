import { expect, type Page, test } from '@playwright/test';
import { chipIce } from '../../src/audio/dinoMoves';
import { waitForGame } from './helpers/game';
import { listen } from './helpers/sound';

/** Where a tower beside the road of the level stands on the screen. */
const TOWER = { x: 659, y: 319 };

/** How often ice was heard to crack, counted once the clicks so far have had their effect. No other sound is as long. */
const cracks = (page: Page) =>
  page.evaluate(async (length) => {
    for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
    return window.effects.filter((each) => Math.abs(each - length) < 0.002).length;
  }, chipIce.seconds);

test('three clicks break the ice around a tower, and the next one selects it', async ({ page }) => {
  test.slow();
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await listen(page);
  await page.goto('/beta/?level=frozen-trial');
  await waitForGame(page);
  const { x, y } = TOWER;
  const panel = page.locator('#tower-panel');
  await page.keyboard.press('1');
  await page.mouse.click(x, y);
  await page.mouse.click(x, y);
  await expect(panel).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.effectsReady)).toBe(true);
  await page.keyboard.press('Enter');
  // Clicks select it until a dino has breathed on it. A slow computer may take so long for its pictures that the ice melts
  // between two clicks, and then the next dino has to come.
  await expect(async () => {
    await page.keyboard.press('Escape');
    const before = await cracks(page);
    for (let i = 0; i < 3; i++) {
      await page.mouse.click(x, y);
      // Two clicks at the same moment would make only one sound.
      await page.waitForTimeout(60);
    }
    expect(await cracks(page)).toBe(before + 3);
    // None of them selected the tower, and the ice is gone.
    await expect(panel).toBeHidden({ timeout: 100 });
    await page.mouse.click(x, y);
    await expect(panel).toBeVisible({ timeout: 2000 });
    expect(await cracks(page)).toBe(before + 3);
  }).toPass({ intervals: [100], timeout: 200_000 });
  expect(errors).toEqual([]);
});
