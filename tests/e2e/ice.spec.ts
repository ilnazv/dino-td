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
  // Clicks select it until the first dino has breathed on it.
  await expect(async () => {
    await page.keyboard.press('Escape');
    await page.mouse.click(x, y);
    expect(await cracks(page)).toBe(1);
  }).toPass({ intervals: [100], timeout: 20_000 });
  await expect(panel).toBeHidden();
  // Two clicks at the same moment would make only one sound.
  for (const count of [2, 3]) {
    await page.mouse.click(x, y);
    await expect.poll(() => cracks(page)).toBe(count);
  }
  await page.mouse.click(x, y);
  await expect(panel).toBeVisible();
  expect(await cracks(page)).toBe(3);
  expect(errors).toEqual([]);
});
