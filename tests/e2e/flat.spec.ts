import { expect, type Page, test } from '@playwright/test';
import { GRASS, startGame } from './helpers/game';

test.use({ deviceScaleFactor: 2 });

/** The drawing's size in screen pixels and on the page. Only a 2D canvas has a 2D context. */
const drawing = (page: Page) =>
  page.locator('#game canvas').evaluate((canvas: HTMLCanvasElement) => ({
    flat: canvas.getContext('2d') !== null,
    pixels: canvas.width,
    width: canvas.clientWidth,
  }));

test('the flat renderer plays the game, sharp and at any size', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await startGame(page, '/?renderer=2d');
  // The renderer is loaded after the page, and the game listens once it is there.
  await expect(page.locator('#game canvas')).toBeVisible();
  await page.keyboard.press('1');
  // The pond in the middle of the map blocks building.
  await page.locator('#game').click();
  await expect(page.locator('#money')).toHaveText('200');
  await page.locator('#game').click({ position: GRASS });
  await expect(page.locator('#money')).toHaveText('170');
  await page.keyboard.press('Escape');
  await page.locator('#game').click({ position: GRASS });
  await expect(page.locator('#tower-panel')).toContainText('Spear thrower');

  // The tower comes along when the map is dragged.
  const moved = { x: GRASS.x + 60, y: GRASS.y + 40 };
  await page.keyboard.press('Escape');
  await page.mouse.move(GRASS.x, GRASS.y);
  await page.mouse.down();
  await page.mouse.move(moved.x, moved.y, { steps: 3 });
  await page.mouse.up();
  await expect(page.locator('#tower-panel')).toBeHidden();
  await page.locator('#game').click({ position: moved });
  await expect(page.locator('#tower-panel')).toContainText('Spear thrower');

  await page.keyboard.press('Enter');
  await expect(page.locator('#wave')).toHaveText('1 / 10');
  // The tower earns money once the dinos reach it, so it is shooting.
  await expect(page.locator('#money')).not.toHaveText('170');

  await expect.poll(() => drawing(page)).toEqual({ flat: true, pixels: 2560, width: 1280 });
  await page.setViewportSize({ width: 800, height: 600 });
  await expect.poll(() => drawing(page)).toEqual({ flat: true, pixels: 1600, width: 800 });
  expect(errors).toEqual([]);
});
