import { expect, type Page, test } from '@playwright/test';
import { GRASS, startGame, waitForGame } from './helpers/game';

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
  await expect(page.locator('#money')).toHaveText('240');
  await page.locator('#game').click({ position: GRASS });
  await expect(page.locator('#money')).toHaveText('215');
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
  await expect(page.locator('#money')).not.toHaveText('215');

  await expect.poll(() => drawing(page)).toEqual({ flat: true, pixels: 2560, width: 1280 });
  await page.setViewportSize({ width: 800, height: 600 });
  await expect.poll(() => drawing(page)).toEqual({ flat: true, pixels: 1600, width: 800 });
  expect(errors).toEqual([]);
});

test('developers can open a level with a river, where no tower can stand', async ({ page }) => {
  await page.goto('/?renderer=2d&level=first-ford');
  await waitForGame(page);
  const { x, y, width, height } = await page.locator('#game canvas').evaluate((canvas) => {
    const bounds = canvas.getBoundingClientRect();
    return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  });
  /** Clicks on a tile of the map, which is 18 by 10 tiles with 1 and 2 around it. */
  const clickTile = (column: number, row: number) => {
    const scale = Math.min(width / 20, height / 14);
    return page.mouse.click(
      x + width / 2 + (column - 8.5) * scale,
      y + height / 2 + (row - 4.5) * scale,
    );
  };
  await page.keyboard.press('1');
  await clickTile(9, 3);
  await expect(page.locator('#money')).toHaveText('230');
  await clickTile(6, 4);
  await expect(page.locator('#money')).toHaveText('205');
});
