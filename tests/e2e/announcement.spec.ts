import { expect, test } from '@playwright/test';
import { startGame } from './helpers/game';

test('each wave is announced until it starts', async ({ page }) => {
  // Run time forward instead of watching the wave, drawing only five times per game second.
  await page.clock.install();
  await page.addInitScript(() => {
    window.requestAnimationFrame = (callback) =>
      window.setTimeout(() => callback(performance.now()), 200);
  });
  await startGame(page);
  const announcement = page.locator('#announcement');
  const row = announcement.locator('tbody tr');

  await expect(announcement).toContainText('Wave 1 is coming');
  await expect(row).toHaveCount(1);
  await expect(row.locator('th, td')).toHaveText(['6 × Compy', '20', '2.2 tiles/s', '0', '1', '2']);

  await page.keyboard.press('Enter');
  await expect(announcement).toBeHidden();
  await page.clock.runFor(20_000);
  await expect(announcement).toContainText('Wave 2 is coming');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('12 × Compy');
});
