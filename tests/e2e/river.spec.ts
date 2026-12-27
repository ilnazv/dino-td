import { expect, test } from '@playwright/test';

test('a level that is not ready cannot be opened in the built game', async ({ page }) => {
  await page.goto('/?level=first-ford');
  await expect(page.getByRole('button', { name: /1\. Valley/ })).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
});
