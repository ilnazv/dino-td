import { expect, type Page } from '@playwright/test';

/** Free grass left of the pond in Valley, in both renderers, while the page has its usual size. */
export const GRASS = { x: 550, y: 360 };

/** Waits until a level that was started can be played. */
export async function waitForGame(page: Page): Promise<void> {
  await expect(page.locator('#hud')).toBeVisible();
  await expect(page.locator('#loading')).toBeHidden();
}

/** Starts the level again. `pass` lets time run in a game where only the test does that. */
export async function restartGame(page: Page, pass = async () => {}): Promise<void> {
  await page.locator('#restart-level').click();
  await pass();
  const question = page.getByRole('dialog', { name: 'Restart the level?' });
  await question.getByRole('button', { name: 'Restart' }).click();
  await pass();
}

/** Goes back to the map of levels, which gives up the game. */
export async function leaveGame(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Level map' }).click();
  await page.getByRole('button', { name: 'Leave' }).click();
}

/** Opens the page and starts the first level from the map. */
export async function startGame(page: Page, url = '/'): Promise<void> {
  await page.goto(url);
  await page.getByRole('button', { name: /1\. Valley/ }).click();
  await waitForGame(page);
}
