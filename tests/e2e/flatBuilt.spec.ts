import { expect, test } from '@playwright/test';
import { startGame } from './helpers/game';

test('the built game draws as usual when asked for the flat renderer', async ({ page }) => {
  await startGame(page, '/?renderer=2d');
  const flat = await page
    .locator('#game canvas')
    .evaluate((canvas: HTMLCanvasElement) => canvas.getContext('2d') !== null);
  expect(flat).toBe(false);
});
