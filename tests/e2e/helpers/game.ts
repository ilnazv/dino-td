import type { Page } from '@playwright/test';

/** Free grass left of the pond in Valley, in both renderers, while the page has its usual size. */
export const GRASS = { x: 550, y: 360 };

/** Opens the page and goes past the main menu into the first level. */
export async function startGame(page: Page, url = '/'): Promise<void> {
  await page.goto(url);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
}
