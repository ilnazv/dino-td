import { expect, test } from '@playwright/test';

test('an address cannot open a level of the river in the built game', async ({ page }) => {
  await page.goto('/?level=first-ford');
  await expect(page.getByRole('button', { name: /1\. Valley/ })).toBeVisible();
  await expect(page.locator('#hud')).toBeHidden();
});
