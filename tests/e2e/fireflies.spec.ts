import { expect, test } from '@playwright/test';
import { waitForGame } from './helpers/game';

test('the button for the next wave says where the fireflies fly', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/beta/?level=firefly-bridge');
  await waitForGame(page);
  const button = page.locator('#start-wave');
  const news = page.locator('#tip-ground');
  // They stay for the first two waves.
  await expect(news).toBeHidden();
  await button.click();
  await expect(button).toBeEnabled({ timeout: 20_000 });
  await button.hover();
  await expect(news).toBeHidden();
  await button.click();
  await button.hover();
  await expect(news).toHaveText('The fireflies fly on towards the village');
  expect(errors).toEqual([]);
});
