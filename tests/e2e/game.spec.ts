import { expect, test } from '@playwright/test';

test('the map loads and responds to mouse and keyboard', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto('/');
  const canvas = page.locator('#game');
  const selected = page.locator('#selected');
  const pause = page.locator('#pause');

  // The camera starts over the middle of the map.
  await canvas.click();
  await expect(selected).toHaveText(/^\d+, \d+$/);
  const centreTile = await selected.textContent();
  await page.keyboard.press('Escape');
  await expect(selected).toHaveText('none');

  // After panning, the same spot on screen is a different tile.
  await page.keyboard.down('d');
  await page.waitForTimeout(500);
  await page.keyboard.up('d');
  await canvas.click();
  await expect(selected).toHaveText(/^\d+, \d+$/);
  await expect(selected).not.toHaveText(centreTile ?? '');
  await canvas.click({ button: 'right' });
  await expect(selected).toHaveText('none');

  await page.keyboard.press('Space');
  await expect(pause).toHaveText('Resume');
  await pause.click();
  await expect(pause).toHaveText('Pause');

  expect(errors).toEqual([]);
});
