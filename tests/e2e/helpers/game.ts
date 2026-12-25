import { expect, type Page } from '@playwright/test';

/** Free grass left of the pond in Valley, in both renderers, while the page has its usual size. */
export const GRASS = { x: 550, y: 360 };

/** Waits until a level that was started can be played. */
export async function waitForGame(page: Page): Promise<void> {
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
}

/** Opens the page and starts the first level from the map. */
export async function startGame(page: Page, url = '/'): Promise<void> {
  await page.goto(url);
  await page.getByRole('button', { name: /1\. Valley/ }).click();
  await waitForGame(page);
}
