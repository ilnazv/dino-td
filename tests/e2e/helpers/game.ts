import type { Page } from '@playwright/test';

/** Opens the page and goes past the main menu into the first level. */
export async function startGame(page: Page, url = '/'): Promise<void> {
  await page.goto(url);
  await page.getByRole('button', { name: 'Start', exact: true }).click();
}
